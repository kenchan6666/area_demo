"""Unified main pipeline - 007 spec.
唯一主流程：image → resize → preprocess_for_structure → SAM2 main segmentation
→ refine main mask → room_splitter → room_validator → polygon → [OCR → text_validation
→ room_name_match → value_resolution → area_calculation] → final response.

verify_mode 在 valid_rooms 後停止，不做 OCR/area。
production_mode 在 valid_rooms 後執行 OCR/area。
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Any

import numpy as np
from shapely.geometry import Polygon

from app.core.config import (
    get_door_closure_strategy,
    get_use_production_segmentation_refactor,
    get_use_yolo_door_detector,
    get_yolo_door_conf_threshold,
    get_yolo_door_model_path,
)
from app.services.floorplan_classifier import classify_floorplan_type
from app.services.image.resize import resize_to_max_side_with_scale
from app.services.splitter_params import get_splitter_params
from app.services.preprocess import (
    preprocess_for_structure,
    preprocess_for_structure_for_splitter_by_type,
    get_door_closing_strength_for_type,
    selective_close_door_gaps,
    selective_close_door_gaps_v2,
)
from app.services.room.fill import (
    fill_room_candidates_from_tiered,
    grow_rooms_from_seeds,
    growable_region_stats,
)
from app.services.room.merge import merge_adjacent_large_candidates
from app.services.room.semantics import run_semantic_analysis
from app.services.room.splitter import filter_room_candidates, split_rooms_from_main_mask
from app.services.room_seed import generate_room_seeds
from app.services.label_seed import generate_label_centered_seeds, merge_geometric_and_label_seeds
from app.services.room.tiering import run_room_tiering
from app.services.room.validator import validate_room_candidates, validate_room_candidates_tiered
from app.services.sam_segment import segment_main_body
from app.services.wall_map import (
    CLEAN_LABELED_BRIDGE_ESCALATION,
    CLEAN_LABELED_WALL_SEED_TRIES,
    DOOR_BRIDGE_KERNEL,
    MAX_DOOR_BRIDGE_ITER,
    build_structure_output,
    bridge_door_gaps,
)
from app.services.ocr_scale import run_ocr
from app.services.polygon import masks_to_polygons
from app.services.pipeline.utils import apply_polygon_postfix_for_doors
from app.services.door_detector import detect_doors_yolo
from app.services.pipeline.domain import (
    build_main_body_domain,
    clip_polygon_to_main_body_raster,
    clip_polygons_list_to_body,
    clip_room_masks_list,
    clip_room_seeds_to_body,
    clip_tiering_result_masks,
    constrain_wall_map_to_body,
    evaluate_body_leakage_guard,
)

logger = logging.getLogger(__name__)

PIPELINE_ROUTE = "unified"


@dataclass
class PipelineContext:
    """主流程上下文，供 log 與 debug 使用。"""

    structure_bbox_used: list | None = None
    structure_bbox_fallback: bool = False
    structure_bbox_source: str = ""
    ignored_border_components_count: int = 0
    resize_scale: float = 1.0
    pixels_per_ft_original_override: float | None = None
    pixels_per_ft_adjusted_override: float | None = None
    main_masks_count: int = 0
    room_candidates_count_before_validation: int = 0
    valid_rooms_count: int = 0
    dropped_room_candidates_count: int = 0
    dropped_reasons_summary: dict = field(default_factory=dict)
    ocr_executed_room_count: int = 0
    area_executed_room_count: int = 0
    area_source_summary: dict = field(default_factory=dict)
    pipeline_route: str = PIPELINE_ROUTE
    # A+B+C 分層
    floorplan_type: str = ""
    classifier_features: dict = field(default_factory=dict)
    splitter_strategy_used: str = ""
    strong_closed_rooms_count: int = 0
    large_space_candidates_count: int = 0
    small_space_candidates_count: int = 0
    large_rooms_merged_count: int = 0
    medium_rooms_kept_count: int = 0
    small_rooms_kept_count: int = 0
    open_areas_kept_count: int = 0
    # 010: 中文房間名稱支持
    chinese_label_support_enabled: bool = False
    matched_zh_labels_count: int = 0
    matched_en_labels_count: int = 0
    lexicon_hit_count: int = 0
    predicted_room_type_hint_counts: dict = field(default_factory=dict)
    high_confidence_rooms_count: int = 0
    low_confidence_rooms_count: int = 0
    unresolved_area_count: int = 0
    unresolved_reinterpreted_count: int = 0
    dropped_count_by_reason: dict = field(default_factory=dict)
    # Room fill / door / text 日誌
    filled_room_count: int = 0
    fill_growth_pixels: int = 0
    fill_stopped_by_wall_count: int = 0
    fill_stopped_by_neighbour_count: int = 0
    door_closing_strength: int = 0
    text_suppression_enabled: bool = True
    ocr_names_matched_count: int = 0
    # Production 分割重構
    use_production_refactor: bool = False
    production_refactor_seeds_used: bool = False
    production_refactor_seed_count: int = 0
    label_seeds_merged: bool = False
    # main_body 硬約束域（verify/production unified，非 demo）
    main_body_domain_pixels: int = 0
    main_body_bbox_xyxy: list = field(default_factory=list)
    wall_pixels_inside_body: int = 0
    wall_pixels_outside_body: int = 0
    wall_ratio_inside_body: float = 0.0
    seeds_clipped_to_body_count: int = 0
    seeds_dropped_outside_body_count: int = 0
    fill_stopped_by_body_boundary: int = 0
    fill_pixels_clipped_to_body: int = 0
    candidate_masks_leakage_count: int = 0
    candidate_outside_body_px_removed: int = 0
    polygon_clip_area_removed_approx: float = 0.0
    segmentation_unreliable_due_to_body_leakage: bool = False
    segmentation_body_leakage_warning: str | None = None


def _refine_main_mask(mask: np.ndarray) -> np.ndarray:
    """輕量精煉主體 mask：閉運算填縫、開運算去毛刺、去除小連通域。與 save_20_val 一致。"""
    import cv2

    before_px = int(np.sum(mask > 0))
    m = (mask > 0).astype(np.uint8) * 255
    k1 = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    k2 = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k1)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, k2)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    out = np.zeros_like(m)
    for i in range(1, num_labels):
        if stats[i, cv2.CC_STAT_AREA] >= 2000:
            out[labels == i] = 255
    after_px = int(np.sum(out > 0))
    logger.info(
        "pipeline: refine_main_mask before_px=%d after_px=%d components_kept=%d (min_area=2000)",
        before_px,
        after_px,
        num_labels - 1,
    )
    return (out > 0).astype(np.uint8)


def _constrain_main_mask_with_structure_support(
    main_mask: np.ndarray,
    structure_preprocessed: np.ndarray | None,
) -> np.ndarray:
    """
    Use structure-derived envelope to suppress SAM main-mask side spill.

    For bad cases where SAM selects side background bands, intersecting with a
    wall-support envelope keeps the building body while removing exterior ribbons.
    """
    if main_mask is None or main_mask.size == 0 or structure_preprocessed is None or structure_preprocessed.size == 0:
        return main_mask
    import cv2

    m = (main_mask > 0).astype(np.uint8) * 255
    s = (structure_preprocessed > 0).astype(np.uint8) * 255
    orig_area = int(np.sum(m > 0))
    if orig_area <= 0:
        return main_mask

    h, w = m.shape[:2]
    # Close small gaps in wall strokes, then fill external contours as body support.
    s_closed = cv2.morphologyEx(s, cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8), iterations=1)
    contours, _ = cv2.findContours(s_closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    support = np.zeros((h, w), dtype=np.uint8)
    min_contour_area = max(1200.0, float(h * w) * 0.0008)
    kept_cnt = 0
    for cnt in contours:
        a = float(cv2.contourArea(cnt))
        if a < min_contour_area:
            continue
        cv2.drawContours(support, [cnt], -1, 255, thickness=-1)
        kept_cnt += 1
    if kept_cnt == 0 or int(np.sum(support > 0)) <= 0:
        return main_mask

    # Slightly expand support to avoid clipping near exterior walls.
    support = cv2.dilate(support, np.ones((9, 9), np.uint8), iterations=1)
    constrained = cv2.bitwise_and(m, support)
    constrained_area = int(np.sum(constrained > 0))
    keep_ratio = float(constrained_area) / float(orig_area)
    if constrained_area >= 5000 and keep_ratio >= 0.35:
        logger.info(
            "pipeline: constrain_main_mask_with_structure_support area_before=%d area_after=%d keep_ratio=%.3f contours_kept=%d",
            orig_area,
            constrained_area,
            keep_ratio,
            kept_cnt,
        )
        return (constrained > 0).astype(np.uint8)
    logger.info(
        "pipeline: constrain_main_mask_with_structure_support skipped area_before=%d area_after=%d keep_ratio=%.3f contours_kept=%d",
        orig_area,
        constrained_area,
        keep_ratio,
        kept_cnt,
    )
    return main_mask


def _get_structure_bbox_hint(structure_image: np.ndarray) -> tuple[list[float], bool, str, int]:
    """
    從結構預處理圖提取主體 bbox：依「是否像建築主體」評分，避免選中整圖級連通域。
    評分：面積、緊湊度、bbox 覆蓋率懲罰、內部孔洞（結構複雜度）。

    Returns:
        ([x1,y1,x2,y2], fallback_to_full_image, structure_bbox_source, ignored_small_count)
    """
    import cv2

    h, w = structure_image.shape[0], structure_image.shape[1]
    full_bbox = [0.0, 0.0, float(w - 1), float(h - 1)]
    if structure_image is None or structure_image.size == 0:
        logger.info("pipeline: _get_structure_bbox_hint empty input fallback_to_full_image=True")
        return (full_bbox, True, "empty_input", 0)

    gray = (
        cv2.cvtColor(structure_image, cv2.COLOR_BGR2GRAY)
        if len(structure_image.shape) == 3
        else structure_image
    )
    if gray.dtype != np.uint8:
        gray = (gray > 0).astype(np.uint8) * 255

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(gray, connectivity=8)
    if num_labels <= 1:
        logger.info("pipeline: _get_structure_bbox_hint no foreground components fallback_to_full_image=True")
        return (full_bbox, True, "no_foreground", 0)

    image_area = h * w
    min_body_ratio = 0.02
    max_body_ratio = 0.82  # 排除整圖級（> 82% 視為 full-image）

    def score_cc(idx: int) -> tuple[float, float, float, float]:
        """
        評分「是否像建築主體」。返回 (score, area_ratio, compactness, full_penalty)。
        建築主體：面積適中、緊湊度中等、有內部結構、非整圖。
        """
        area = stats[idx, cv2.CC_STAT_AREA]
        x = stats[idx, cv2.CC_STAT_LEFT]
        y = stats[idx, cv2.CC_STAT_TOP]
        bw = stats[idx, cv2.CC_STAT_WIDTH]
        bh = stats[idx, cv2.CC_STAT_HEIGHT]
        bbox_area = max(1, bw * bh)
        area_ratio = area / image_area
        compactness = area / bbox_area
        # 整圖懲罰：bbox 覆蓋率過高 = 可能是 full-image
        bbox_coverage_w = bw / w if w > 0 else 0
        bbox_coverage_h = bh / h if h > 0 else 0
        full_penalty = 1.0
        if bbox_coverage_w > 0.9 and bbox_coverage_h > 0.9:
            full_penalty = 0.1  # 強懲罰
        elif bbox_coverage_w > 0.85 or bbox_coverage_h > 0.85:
            full_penalty = 0.4
        elif area_ratio > 0.85:
            full_penalty = 0.2
        # 內部孔洞：建築有房間，結構有孔洞。用 contour 數量近似
        region_mask = (labels == idx).astype(np.uint8) * 255
        contours, _ = cv2.findContours(region_mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
        hole_bonus = 1.0 + 0.1 * min(len(contours) - 1, 5)  # 有孔洞略加分
        # 面積適中（10%~60%）較像主體
        area_score = 1.0
        if area_ratio < 0.05:
            area_score = 0.5
        elif 0.1 <= area_ratio <= 0.6:
            area_score = 1.2
        elif area_ratio > 0.75:
            area_score = 0.3
        # 緊湊度：0.2~0.7 較像建築（牆體網絡）
        compact_score = 0.7 + 0.3 * compactness if compactness < 0.8 else 0.9
        score = area_score * compact_score * full_penalty * hole_bonus
        return (score, area_ratio, compactness, full_penalty)

    candidates: list[tuple[int, float, float, float, float]] = []
    ignored_small = 0
    for i in range(1, num_labels):
        area = stats[i, cv2.CC_STAT_AREA]
        if area < image_area * min_body_ratio:
            ignored_small += 1
            continue
        if area > image_area * max_body_ratio:
            ignored_small += 1
            continue
        sc, ar, comp, fp = score_cc(i)
        candidates.append((i, sc, ar, comp, fp))

    if not candidates:
        logger.info(
            "pipeline: _get_structure_bbox_hint no candidates (ignored=%d) fallback_to_full_image=True",
            ignored_small,
        )
        return (full_bbox, True, "no_valid_candidates", ignored_small)

    best = max(candidates, key=lambda x: x[1])
    best_idx, best_score, best_ar, best_comp, best_fp = best[0], best[1], best[2], best[3], best[4]
    x = stats[best_idx, cv2.CC_STAT_LEFT]
    y = stats[best_idx, cv2.CC_STAT_TOP]
    bw = stats[best_idx, cv2.CC_STAT_WIDTH]
    bh = stats[best_idx, cv2.CC_STAT_HEIGHT]
    margin = max(8, int(0.02 * min(h, w)))
    x1 = max(0, x - margin)
    y1 = max(0, y - margin)
    x2 = min(w - 1, x + bw + margin)
    y2 = min(h - 1, y + bh + margin)
    bbox = [float(x1), float(y1), float(x2), float(y2)]
    best_area = stats[best_idx, cv2.CC_STAT_AREA]
    logger.info(
        "pipeline: _get_structure_bbox_hint structure_bbox_source=best_building_like "
        "bbox=[%.0f,%.0f,%.0f,%.0f] area=%.0f (%.1f%% image) compactness=%.2f score=%.3f full_penalty=%.2f fallback_to_full_image=False",
        x1, y1, x2, y2, best_area, 100 * best_ar, best_comp, best_score, best_fp,
    )
    return (bbox, False, "best_building_like", ignored_small)


def _build_structure_fallback_main_mask(structure_image: np.ndarray) -> np.ndarray | None:
    """
    Build a coarse building-body mask from structure_preprocessed when SAM2 main body
    predictor is unavailable. This keeps pipeline alive instead of hard-failing.
    """
    if structure_image is None or structure_image.size == 0:
        return None
    import cv2

    gray = (
        cv2.cvtColor(structure_image, cv2.COLOR_BGR2GRAY)
        if len(structure_image.shape) == 3
        else structure_image
    )
    if gray.dtype != np.uint8:
        gray = (gray > 0).astype(np.uint8) * 255
    binary = (gray > 0).astype(np.uint8) * 255
    if int(np.sum(binary > 0)) <= 0:
        return None

    # Light close to reconnect thin wall strokes and produce a coarse body envelope.
    closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8), iterations=1)
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None

    h, w = closed.shape[:2]
    min_area = max(2000.0, float(h * w) * 0.005)
    out = np.zeros((h, w), dtype=np.uint8)
    kept = 0
    for cnt in contours:
        if float(cv2.contourArea(cnt)) < min_area:
            continue
        cv2.drawContours(out, [cnt], -1, 255, thickness=-1)
        kept += 1
    if kept == 0 or int(np.sum(out > 0)) <= 0:
        return None
    return out


# 主流程 resize 尺度：與 save_20_val 一致，verify/production 共用
PIPELINE_RESIZE_MAX_SIDE = 1024


def run_unified_pipeline_verify(
    image_bgr: np.ndarray,
    max_side: int = PIPELINE_RESIZE_MAX_SIDE,
    device: str | None = None,
    close_doors: bool = True,
    door_assignment_mode: str = "bridge",
) -> dict[str, Any]:
    """
    verify_mode：走統一主幹，在 valid_rooms 後停止。
    主體分割：單一 structure_bbox → 單次 SAM2 predict → 單一 main_mask。
    不做 OCR / area / LLM refine。
    """
    ctx = PipelineContext()
    logger.info(
        "pipeline: [1/9] run_unified_pipeline_verify START max_side=%d mode=single-body A+B+C close_doors=%s",
        max_side,
        close_doors,
    )
    image, resize_scale = resize_to_max_side_with_scale(image_bgr, max_side=max_side)
    ctx.resize_scale = resize_scale
    logger.info("pipeline: [2/9] resize done shape=%s resize_scale=%.4f", image.shape, resize_scale)
    structure_preprocessed = preprocess_for_structure(image)
    structure_bbox, structure_bbox_fallback, structure_bbox_source, ignored_border = _get_structure_bbox_hint(structure_preprocessed)
    ctx.structure_bbox_used = structure_bbox
    ctx.structure_bbox_fallback = structure_bbox_fallback
    ctx.structure_bbox_source = structure_bbox_source
    ctx.ignored_border_components_count = ignored_border  # 實際為 ignored_small_count
    logger.info(
        "pipeline: [3/9] preprocess_for_structure done structure_bbox_hint=%s structure_bbox_source=%s fallback_to_full_image=%s ignored_border=%d",
        structure_bbox,
        structure_bbox_source,
        structure_bbox_fallback,
        ignored_border,
    )

    main_mask, main_meta = segment_main_body(
        image,
        body_bbox_hint=structure_bbox,
        device=device,
    )
    ctx.main_masks_count = main_meta.get("main_masks_count", 0)

    if main_mask is None or main_mask.size == 0:
        fallback_main_mask = _build_structure_fallback_main_mask(structure_preprocessed)
        if fallback_main_mask is None:
            logger.warning("pipeline: segment_main_body returned empty and structure fallback failed, aborting verify")
            return {
                "main_mask": None,
                "room_candidates": [],
                "valid_rooms": [],
                "polygons": [],
                "door_closure_meta": {
                    "enabled": bool(close_doors),
                    "strategy": "selective_gap_bridging_v1",
                    "candidate_count": 0,
                    "bridged_count": 0,
                    "rejected_corridor_count": 0,
                    "rejected_uncertain_count": 0,
                },
                "closed_wall_mask_meta": {
                    "applied": bool(close_doors),
                    "source": "closed_wall_mask" if close_doors else "legacy_wall_mask",
                },
                "context": ctx,
                "image": image,
            }
        main_mask = fallback_main_mask
        ctx.main_masks_count = 1
        logger.warning(
            "pipeline: segment_main_body returned empty, using structure fallback main mask "
            "pixels=%d",
            int(np.sum(main_mask > 0)),
        )

    logger.info("pipeline: [4/9] segment_main_body done, refining main_mask + building segmentation domain")
    main_mask_refined = _refine_main_mask(main_mask)
    main_mask_refined = _constrain_main_mask_with_structure_support(main_mask_refined, structure_preprocessed)
    _body_domain = build_main_body_domain(main_mask_refined)
    main_mask_refined = _body_domain.mask
    ctx.main_body_domain_pixels = _body_domain.pixels
    ctx.main_body_bbox_xyxy = list(_body_domain.bbox_xyxy)

    def _apply_wall_body_constraint(wmap: np.ndarray | None) -> np.ndarray | None:
        """牆圖僅在主體內生效；更新 ctx 牆體統計。"""
        if wmap is None or wmap.size == 0:
            return wmap
        out, st = constrain_wall_map_to_body(wmap, main_mask_refined)
        ctx.wall_pixels_inside_body = st.wall_pixels_inside_body
        ctx.wall_pixels_outside_body = st.wall_pixels_outside_body
        ctx.wall_ratio_inside_body = st.wall_ratio_inside_body
        return out

    def _build_topology_wall_map(wmap: np.ndarray | None) -> np.ndarray | None:
        """
        Build a stricter topology wall map for stubborn weak-closed plans.
        This enforces hard barriers during growth instead of relying on post-fix absorb.
        """
        if wmap is None or wmap.size == 0:
            return wmap
        import cv2 as _cv2

        out = (wmap > 0).astype(np.uint8) * 255
        if fp_class.floorplan_type in {"clean_labeled_floorplan", "open_large_space_weak_closed"}:
            out = _cv2.dilate(out, np.ones((3, 3), np.uint8), iterations=1)
            out = _cv2.morphologyEx(out, _cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8), iterations=1)
        return _apply_wall_body_constraint(out)

    # C: 圖紙分類
    fp_class = classify_floorplan_type(structure_preprocessed, image)
    ctx.floorplan_type = fp_class.floorplan_type
    ctx.classifier_features = fp_class.classifier_features
    logger.info("pipeline: [5/9] floorplan_classifier type=%s reason=%s", fp_class.floorplan_type, fp_class.classifier_reason)

    ctx.use_production_refactor = get_use_production_segmentation_refactor()
    bridged_wall_map = None
    room_masks_raw: list = []
    closed_wall_mask_latest: np.ndarray | None = None
    door_candidate_count = 0
    door_bridged_count = 0
    door_symbol_count = 0
    door_effective_closed_count = 0
    door_rejected_corridor_count = 0
    door_rejected_uncertain_count = 0
    door_strategy_configured = get_door_closure_strategy()
    door_strategy_runtime = "legacy_backup"
    door_shadow_v2_meta: dict[str, int] | None = None

    def _apply_door_closure_with_strategy(
        wall_map_in: np.ndarray,
        *,
        bridge_k: int,
        bridge_i: int,
    ) -> tuple[np.ndarray, int]:
        nonlocal door_candidate_count, door_bridged_count, door_symbol_count, door_effective_closed_count
        nonlocal door_rejected_corridor_count, door_rejected_uncertain_count
        nonlocal closed_wall_mask_latest, door_strategy_runtime, door_shadow_v2_meta
        if wall_map_in is None or wall_map_in.size == 0:
            return wall_map_in, 0
        if (not close_doors) or bridge_i <= 0:
            closed_wall_mask_latest = wall_map_in
            return wall_map_in, 0

        closed, bridged_count = bridge_door_gaps(
            wall_map_in,
            main_mask_refined,
            kernel_size=bridge_k,
            max_iter=bridge_i,
            floorplan_type=fp_class.floorplan_type,
        )
        closed_wall_mask_latest = closed
        door_candidate_count = int(bridged_count)
        door_bridged_count = int(bridged_count)
        door_symbol_count = 0
        door_effective_closed_count = 0
        door_rejected_corridor_count = 0
        door_rejected_uncertain_count = 0
        return closed, int(bridged_count)

    if ctx.use_production_refactor:
        ctx.splitter_strategy_used = "production_refactor"
        import cv2 as _cv2

        gray_img = _cv2.cvtColor(image, _cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        main_bin = (main_mask_refined > 0).astype(np.uint8) * 255
        main_area = int(np.sum(main_bin > 0))

        def _wall_ratio(bridged: np.ndarray | None) -> float:
            if main_area <= 0 or bridged is None or bridged.size == 0:
                return 1.0
            return float(np.sum(bridged > 0)) / float(main_area)

        use_preprocess_fallback = False
        bridged_wall_map: np.ndarray | None = None
        seeds: list = []
        struct_out: Any = None
        wall_ratio = 1.0
        ocr_boxes: list = []

        def _attempt_pass(*, light: bool, bridge_k: int, bridge_i: int) -> tuple[Any, np.ndarray, float]:
            so = build_structure_output(gray_img, floorplan_type=fp_class.floorplan_type, light=light)
            wi = _cv2.bitwise_and(so.wall_map, so.wall_map, mask=main_bin)
            wi = _erase_room_label_text_from_wall(wi)
            bw, _ = _apply_door_closure_with_strategy(wi, bridge_k=bridge_k, bridge_i=bridge_i)
            bw = _apply_wall_body_constraint(bw)
            return so, bw, _wall_ratio(bw)

        # clean_labeled/text_noise：OCR label seed 須在 wall 重試之前取得
        label_seed_pairs: list = []
        if fp_class.floorplan_type in {"clean_labeled_floorplan", "text_noise_fine_lines"}:
            try:
                ocr_boxes = run_ocr(image)
                label_seed_pairs = generate_label_centered_seeds(main_mask_refined, ocr_boxes)
                logger.info(
                    "pipeline: %s OCR label_seed_pairs=%d",
                    fp_class.floorplan_type,
                    len(label_seed_pairs),
                )
            except Exception as e:
                logger.warning("pipeline: %s OCR/label_seed failed %s", fp_class.floorplan_type, e)
                label_seed_pairs = []
                ocr_boxes = []

        def _erase_room_label_text_from_wall(wall_map_in: np.ndarray | None) -> np.ndarray | None:
            """Carve OCR room-label pixels from wall map to avoid text behaving as walls."""
            if (
                wall_map_in is None
                or wall_map_in.size == 0
                or fp_class.floorplan_type not in {"clean_labeled_floorplan", "text_noise_fine_lines"}
                or not ocr_boxes
            ):
                return wall_map_in
            try:
                from app.services.naming.lexicon import match_room_name_to_lexicon
            except Exception:
                return wall_map_in
            out = wall_map_in.copy()
            carved = 0
            for box, text in ocr_boxes:
                t = (text or "").strip()
                if not t or match_room_name_to_lexicon(t) is None:
                    continue
                try:
                    pts = np.array([[int(p[0]), int(p[1])] for p in box], dtype=np.int32)
                except Exception:
                    continue
                if pts.shape[0] < 3:
                    continue
                m = np.zeros_like(out, dtype=np.uint8)
                _cv2.fillPoly(m, [pts], 255)
                m = _cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=1)
                removed = int(np.sum(_cv2.bitwise_and(out, m) > 0))
                if removed > 0:
                    out = _cv2.bitwise_and(out, _cv2.bitwise_not(m))
                    carved += removed
            if carved > 0:
                logger.info("pipeline: clean_labeled text-wall carve removed_px=%d", carved)
            return out

        if fp_class.floorplan_type == "clean_labeled_floorplan":
            # 邊緣牆圖 + 多檔重試 + 保守門橋；避免 CC 全圖當牆導致 wall_ratio≈1、seeds=0 立刻 watershed
            wall_try_accepted = False
            best_pick: tuple[int, int, float, Any, Any, float, list] | None = None
            for ti, (profile, light_cc, bk, bi) in enumerate(CLEAN_LABELED_WALL_SEED_TRIES):
                so = build_structure_output(
                    gray_img,
                    floorplan_type=fp_class.floorplan_type,
                    light=light_cc,
                    wall_profile=profile,
                )
                wi = _cv2.bitwise_and(so.wall_map, so.wall_map, mask=main_bin)
                wi = _erase_room_label_text_from_wall(wi)
                wr_unbr = _wall_ratio(wi)
                bw, bcount = _apply_door_closure_with_strategy(wi, bridge_k=bk, bridge_i=bi)
                bw = _apply_wall_body_constraint(bw)
                wr = _wall_ratio(bw)
                gst = growable_region_stats(main_mask_refined, bw)
                seeds_try = generate_room_seeds(
                    main_mask_refined,
                    bw,
                    text_noise_mask=so.text_noise_mask,
                    symbol_noise_mask=so.symbol_noise_mask,
                )
                logger.info(
                    "pipeline: clean_labeled wall_try[%d/%d] profile=%s cc_light=%s bridge_k=%d bridge_i=%d "
                    "wr_unbridged=%.3f wr_bridged=%.3f door_bridge_count=%d growable_px=%d seeds=%d",
                    ti + 1,
                    len(CLEAN_LABELED_WALL_SEED_TRIES),
                    profile,
                    light_cc,
                    bk,
                    bi,
                    wr_unbr,
                    wr,
                    bcount,
                    gst["growable_px"],
                    len(seeds_try),
                )
                cand_key = (len(seeds_try), gst["growable_px"], -wr)
                prev_key = (
                    (best_pick[0], best_pick[1], best_pick[2]) if best_pick is not None else (-1, -1, -1e9)
                )
                if best_pick is None or cand_key > prev_key:
                    best_pick = (
                        cand_key[0],
                        cand_key[1],
                        cand_key[2],
                        so,
                        bw,
                        wr,
                        seeds_try,
                    )
                if len(seeds_try) >= 2 and wr <= 0.95 and gst["growable_px"] >= 4000:
                    struct_out, bridged_wall_map, wall_ratio, seeds = so, bw, wr, seeds_try
                    wall_try_accepted = True
                    use_preprocess_fallback = False
                    logger.info(
                        "pipeline: clean_labeled wall_try ACCEPT profile=%s wr=%.3f growable_px=%d seeds=%d",
                        profile,
                        wr,
                        gst["growable_px"],
                        len(seeds_try),
                    )
                    break
            if not wall_try_accepted and best_pick is not None:
                sn, gp, _neg_wr, so, bw, wr, seeds_try = best_pick
                struct_out, bridged_wall_map, wall_ratio, seeds = so, bw, wr, seeds_try
                if sn >= 2 and gp >= 2500:
                    use_preprocess_fallback = False
                    logger.info(
                        "pipeline: clean_labeled wall_try BEST_FALLBACK seeds=%d growable_px=%d wr=%.3f",
                        sn,
                        gp,
                        wr,
                    )
                elif sn >= 2 and gp >= 1200:
                    use_preprocess_fallback = False
                    logger.warning(
                        "pipeline: clean_labeled wall_try RELAXED seeds=%d growable_px=%d wr=%.3f",
                        sn,
                        gp,
                        wr,
                    )
                else:
                    use_preprocess_fallback = True
                    logger.info(
                        "pipeline: clean_labeled wall_try no viable pick seeds=%d growable_px=%d wr=%.3f -> preprocess fallback",
                        sn,
                        gp,
                        wr,
                    )

            if struct_out is not None and fp_class.floorplan_type == "clean_labeled_floorplan" and len(seeds) < 2:
                wi_base = _cv2.bitwise_and(struct_out.wall_map, struct_out.wall_map, mask=main_bin)
                for bk, bi in CLEAN_LABELED_BRIDGE_ESCALATION:
                    if len(seeds) >= 2:
                        break
                    bw_esc, _ = _apply_door_closure_with_strategy(wi_base, bridge_k=bk, bridge_i=bi)
                    bw_esc = _apply_wall_body_constraint(bw_esc)
                    wr_esc = _wall_ratio(bw_esc)
                    if wr_esc > 0.98:
                        logger.info(
                            "pipeline: clean_labeled skip bridge (%d,%d) wall_ratio=%.2f too dense",
                            bk,
                            bi,
                            wr_esc,
                        )
                        continue
                    seeds_try = generate_room_seeds(
                        main_mask_refined,
                        bw_esc,
                        text_noise_mask=struct_out.text_noise_mask,
                        symbol_noise_mask=struct_out.symbol_noise_mask,
                    )
                    gst_e = growable_region_stats(main_mask_refined, bw_esc)
                    logger.info(
                        "pipeline: clean_labeled bridge_escalate (%d,%d) seeds=%d growable_px=%d wr=%.3f",
                        bk,
                        bi,
                        len(seeds_try),
                        gst_e["growable_px"],
                        wr_esc,
                    )
                    if len(seeds_try) >= 2:
                        seeds = seeds_try
                        bridged_wall_map = bw_esc
                        wall_ratio = wr_esc
                        use_preprocess_fallback = False
                        break
                    if len(seeds_try) > len(seeds):
                        seeds = seeds_try
                        bridged_wall_map = bw_esc
                        wall_ratio = wr_esc
                        if len(seeds) >= 2:
                            use_preprocess_fallback = False

            if fp_class.floorplan_type == "clean_labeled_floorplan" and label_seed_pairs:
                seeds = merge_geometric_and_label_seeds(
                    seeds,
                    label_seed_pairs,
                    ensure_min_geometric=2,
                )
                ctx.label_seeds_merged = True
                logger.info("pipeline: clean_labeled merged geometric+label total=%d", len(seeds))

        else:
            # 非 clean_labeled 路徑：wall_ratio 過高時提早降級，避免牆圖吞掉可生長域（只剩極少候選）
            dense_wall_ratio_threshold = 0.95
            if fp_class.floorplan_type == "text_noise_fine_lines":
                dense_wall_ratio_threshold = 0.75
            elif fp_class.floorplan_type == "open_large_space_weak_closed":
                dense_wall_ratio_threshold = 0.90

            struct_out, bridged_wall_map, wall_ratio = _attempt_pass(
                light=False,
                bridge_k=DOOR_BRIDGE_KERNEL,
                bridge_i=MAX_DOOR_BRIDGE_ITER,
            )
            if wall_ratio > dense_wall_ratio_threshold:
                logger.info(
                    "pipeline: wall_ratio=%.2f > %.2f (type=%s), retry lighter wall_map + default bridge",
                    wall_ratio,
                    dense_wall_ratio_threshold,
                    fp_class.floorplan_type,
                )
                struct_out, bridged_wall_map, wall_ratio = _attempt_pass(
                    light=True,
                    bridge_k=DOOR_BRIDGE_KERNEL,
                    bridge_i=MAX_DOOR_BRIDGE_ITER,
                )
            if wall_ratio > dense_wall_ratio_threshold:
                logger.info(
                    "pipeline: wall_ratio=%.2f > %.2f (type=%s), retry light wall_map with no door bridge",
                    wall_ratio,
                    dense_wall_ratio_threshold,
                    fp_class.floorplan_type,
                )
                struct_out, bridged_wall_map, wall_ratio = _attempt_pass(
                    light=True,
                    bridge_k=DOOR_BRIDGE_KERNEL,
                    bridge_i=0,
                )
            if wall_ratio > dense_wall_ratio_threshold:
                logger.info(
                    "pipeline: wall_ratio=%.2f > %.2f after retries (type=%s), use preprocess fallback",
                    wall_ratio,
                    dense_wall_ratio_threshold,
                    fp_class.floorplan_type,
                )
                use_preprocess_fallback = True
                bridged_wall_map = None
                seeds = []
            else:
                seeds = generate_room_seeds(
                    main_mask_refined,
                    bridged_wall_map,
                    text_noise_mask=struct_out.text_noise_mask,
                    symbol_noise_mask=struct_out.symbol_noise_mask,
                )

        # 若合併後仍 <2：純 label seed + 最輕牆圖（無門橋）再試 grow
        if (
            fp_class.floorplan_type in {"clean_labeled_floorplan", "text_noise_fine_lines"}
            and label_seed_pairs
            and len(label_seed_pairs) >= 2
            and len(seeds) < 2
        ):
            was_fb = use_preprocess_fallback
            seeds = [s for s, _, _ in label_seed_pairs]
            ctx.label_seeds_merged = True
            if fp_class.floorplan_type == "clean_labeled_floorplan":
                struct_out = build_structure_output(
                    gray_img,
                    floorplan_type=fp_class.floorplan_type,
                    light=False,
                    wall_profile="edge_light",
                )
            else:
                # text_noise: use clean_labeled edge-light profile as rescue wall map.
                # This matches the stable legacy rescue behavior and avoids dense-wall lock.
                struct_out = build_structure_output(
                    gray_img,
                    floorplan_type="clean_labeled_floorplan",
                    light=False,
                    wall_profile="edge_light",
                )
            bridged_wall_map = _cv2.bitwise_and(struct_out.wall_map, struct_out.wall_map, mask=main_bin)
            bridged_wall_map = _erase_room_label_text_from_wall(bridged_wall_map)
            bridged_wall_map, _ = _apply_door_closure_with_strategy(bridged_wall_map, bridge_k=3, bridge_i=0)
            bridged_wall_map = _apply_wall_body_constraint(bridged_wall_map)
            wall_ratio = _wall_ratio(bridged_wall_map)
            use_preprocess_fallback = False
            gst_r = growable_region_stats(main_mask_refined, bridged_wall_map)
            logger.info(
                "pipeline: %s label-only recovery seeds=%d wall_ratio=%.3f growable_px=%d (had_preprocess_fallback=%s)",
                fp_class.floorplan_type,
                len(seeds),
                wall_ratio,
                gst_r["growable_px"],
                was_fb,
            )

        if seeds:
            seeds, _smeta_final = clip_room_seeds_to_body(seeds, main_mask_refined)
            ctx.seeds_clipped_to_body_count = _smeta_final.get("seeds_clipped_to_body", 0)
            ctx.seeds_dropped_outside_body_count = _smeta_final.get("seeds_dropped_outside_body", 0)

        ctx.production_refactor_seed_count = len(seeds)
        large_seed_iter_cap = None
        if len(seeds) >= 2 and not use_preprocess_fallback:
            if bridged_wall_map is not None and bridged_wall_map.size > 0:
                bridged_wall_map = _apply_wall_body_constraint(bridged_wall_map)
                bridged_wall_map = _build_topology_wall_map(bridged_wall_map)
            if fp_class.floorplan_type == "open_large_space_weak_closed":
                # Structural guard: avoid first-pass mega-grow on weak-closed plans.
                large_seed_iter_cap = 22
            room_masks_raw, _ = grow_rooms_from_seeds(
                seeds,
                main_mask_refined,
                bridged_wall_map,
                strict_wall_block=(fp_class.floorplan_type in {"clean_labeled_floorplan", "open_large_space_weak_closed"}),
                large_seed_max_iter_override=large_seed_iter_cap,
                competitive_claim=(fp_class.floorplan_type in {"clean_labeled_floorplan", "open_large_space_weak_closed"}),
            )
            ctx.production_refactor_seeds_used = True
            logger.info("pipeline: [5a/9] production_refactor seeds=%d -> filled candidates=%d", len(seeds), len(room_masks_raw))
        else:
            # seeds < 2 時用原 preprocess 做 watershed（較穩於 dense wall_map）
            fallback_wall_map = closed_wall_mask_latest if close_doors else bridged_wall_map
            if fallback_wall_map is not None and fallback_wall_map.size > 0:
                fallback_wall_map = _apply_wall_body_constraint(fallback_wall_map)
                fallback_wall_map = _build_topology_wall_map(fallback_wall_map)
            room_masks_raw = split_rooms_from_main_mask(
                main_mask_refined,
                image,
                structure_image=structure_preprocessed,
                floorplan_type=fp_class.floorplan_type,
                wall_map=fallback_wall_map,
            )
            # Keep fallback wall map for downstream fill to stay consistent with splitter path.
            bridged_wall_map = fallback_wall_map
            logger.info("pipeline: [5a/9] production_refactor seeds=%d < 2, fallback watershed (preprocess) candidates=%d", len(seeds), len(room_masks_raw))
    else:
        ctx.splitter_strategy_used = get_splitter_params(fp_class.floorplan_type).strategy_name
        splitter_wall_map = None
        if close_doors:
            import cv2 as _cv2

            gray_img = _cv2.cvtColor(image, _cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
            wall_base = preprocess_for_structure_for_splitter_by_type(gray_img, floorplan_type=fp_class.floorplan_type)
            wall_base = _apply_wall_body_constraint(wall_base)
            if wall_base is not None and wall_base.size > 0:
                closed, _ = _apply_door_closure_with_strategy(
                    wall_base,
                    bridge_k=DOOR_BRIDGE_KERNEL,
                    bridge_i=MAX_DOOR_BRIDGE_ITER,
                )
                closed_wall_mask_latest = closed
                splitter_wall_map = _build_topology_wall_map(closed)
        room_masks_raw = split_rooms_from_main_mask(
            main_mask_refined,
            image,
            structure_image=structure_preprocessed,
            floorplan_type=fp_class.floorplan_type,
            wall_map=splitter_wall_map,
        )
    room_masks_raw, split_domain_stats = clip_room_masks_list(room_masks_raw, main_mask_refined)
    ctx.candidate_masks_leakage_count = split_domain_stats.masks_with_leakage
    ctx.candidate_outside_body_px_removed = split_domain_stats.total_pixels_removed
    logger.info("pipeline: [6/9] room_splitter raw_candidates=%d strategy=%s refactor=%s", len(room_masks_raw), ctx.splitter_strategy_used or "N/A", ctx.use_production_refactor)
    main_mask_area = int(np.sum(main_mask_refined > 0)) if main_mask_refined is not None else None
    min_room_px = 1200 if fp_class.floorplan_type == "clean_labeled_floorplan" else None
    room_masks = filter_room_candidates(
        room_masks_raw,
        main_mask_area=main_mask_area,
        min_room_area_px=min_room_px,
        floorplan_type=fp_class.floorplan_type,
    )
    room_masks, filt_domain_stats = clip_room_masks_list(room_masks, main_mask_refined)
    ctx.candidate_masks_leakage_count += filt_domain_stats.masks_with_leakage
    ctx.candidate_outside_body_px_removed += filt_domain_stats.total_pixels_removed
    logger.info("pipeline: [6/9] filter_room_candidates raw=%d filtered=%d", len(room_masks_raw), len(room_masks))

    # text_noise 兜底：若 dense wall 導致 fallback 後只剩極少候選，嘗試 OCR label-seed + edge_light 牆圖救援
    if (
        ctx.use_production_refactor
        and fp_class.floorplan_type == "text_noise_fine_lines"
        and (use_preprocess_fallback or int(ctx.production_refactor_seed_count or 0) < 2)
        and len(room_masks) <= 4
    ):
        rescue_label_seed_pairs: list = []
        try:
            rescue_ocr_boxes = run_ocr(image)
            rescue_label_seed_pairs = generate_label_centered_seeds(main_mask_refined, rescue_ocr_boxes)
        except Exception as e:
            logger.warning("pipeline: text_noise rescue OCR/label_seed failed %s", e)
            rescue_label_seed_pairs = []

        if len(rescue_label_seed_pairs) >= 3:
            base_filtered_count = len(room_masks)
            rescue_seeds = [s for s, _, _ in rescue_label_seed_pairs]
            rescue_seeds, rescue_seed_meta = clip_room_seeds_to_body(rescue_seeds, main_mask_refined)
            rescue_so = build_structure_output(
                gray_img,
                floorplan_type="clean_labeled_floorplan",
                light=False,
                wall_profile="edge_light",
            )
            rescue_wall = _cv2.bitwise_and(rescue_so.wall_map, rescue_so.wall_map, mask=main_bin)
            rescue_wall, _ = _apply_door_closure_with_strategy(rescue_wall, bridge_k=3, bridge_i=0)
            rescue_wall = _apply_wall_body_constraint(rescue_wall)
            rescue_wall = _build_topology_wall_map(rescue_wall)
            rescue_wr = _wall_ratio(rescue_wall)
            rescue_gst = growable_region_stats(main_mask_refined, rescue_wall)
            logger.info(
                "pipeline: text_noise rescue try label_seeds=%d clipped=%d dropped=%d wall_ratio=%.3f growable_px=%d base_filtered=%d",
                len(rescue_seeds),
                rescue_seed_meta.get("seeds_clipped_to_body", 0),
                rescue_seed_meta.get("seeds_dropped_outside_body", 0),
                rescue_wr,
                rescue_gst.get("growable_px", 0),
                base_filtered_count,
            )

            if len(rescue_seeds) >= 3:
                rescue_raw, _ = grow_rooms_from_seeds(
                    rescue_seeds,
                    main_mask_refined,
                    rescue_wall,
                    strict_wall_block=(fp_class.floorplan_type in {"clean_labeled_floorplan", "open_large_space_weak_closed"}),
                    large_seed_max_iter_override=large_seed_iter_cap,
                    competitive_claim=(fp_class.floorplan_type in {"clean_labeled_floorplan", "open_large_space_weak_closed"}),
                )
                rescue_raw, rescue_split_stats = clip_room_masks_list(rescue_raw, main_mask_refined)
                rescue_filtered = filter_room_candidates(
                    rescue_raw,
                    main_mask_area=main_mask_area,
                    min_room_area_px=min_room_px,
                    floorplan_type=fp_class.floorplan_type,
                )
                rescue_filtered, rescue_filt_stats = clip_room_masks_list(rescue_filtered, main_mask_refined)
                logger.info(
                    "pipeline: text_noise rescue result raw=%d filtered=%d (base=%d)",
                    len(rescue_raw),
                    len(rescue_filtered),
                    base_filtered_count,
                )
                if len(rescue_filtered) > base_filtered_count:
                    room_masks_raw = rescue_raw
                    room_masks = rescue_filtered
                    bridged_wall_map = rescue_wall
                    use_preprocess_fallback = False
                    ctx.label_seeds_merged = True
                    ctx.production_refactor_seeds_used = True
                    ctx.production_refactor_seed_count = len(rescue_seeds)
                    ctx.seeds_clipped_to_body_count = rescue_seed_meta.get("seeds_clipped_to_body", 0)
                    ctx.seeds_dropped_outside_body_count = rescue_seed_meta.get("seeds_dropped_outside_body", 0)
                    ctx.candidate_masks_leakage_count = (
                        rescue_split_stats.masks_with_leakage + rescue_filt_stats.masks_with_leakage
                    )
                    ctx.candidate_outside_body_px_removed = (
                        rescue_split_stats.total_pixels_removed + rescue_filt_stats.total_pixels_removed
                    )
                    logger.info(
                        "pipeline: text_noise rescue ADOPTED filtered=%d > base=%d",
                        len(room_masks),
                        base_filtered_count,
                    )
                else:
                    logger.info("pipeline: text_noise rescue skipped (not better than base)")
        else:
            logger.info(
                "pipeline: text_noise rescue skipped (label_seeds=%d < 3)",
                len(rescue_label_seed_pairs),
            )

    ctx.room_candidates_count_before_validation = len(room_masks)

    # A+B: 強閉合優先 + 大/小空間分支 + unresolved
    tiering_result = run_room_tiering(
        room_masks,
        main_mask_refined,
        (image.shape[0], image.shape[1]),
        floorplan_type=fp_class.floorplan_type,
    )
    ctx.strong_closed_rooms_count = len(tiering_result.strong_closed_rooms)
    ctx.large_space_candidates_count = len(tiering_result.large_space_rooms)
    ctx.small_space_candidates_count = len(tiering_result.small_space_rooms)
    ctx.unresolved_area_count = len(tiering_result.unresolved_or_open_area)
    ctx.unresolved_reinterpreted_count = len(tiering_result.unresolved_polygons)
    logger.info(
        "pipeline: [7/9] room_tiering strong=%d large=%d small=%d unresolved=%d",
        ctx.strong_closed_rooms_count, ctx.large_space_candidates_count,
        ctx.small_space_candidates_count, ctx.unresolved_area_count,
    )
    clip_tiering_result_masks(tiering_result, main_mask_refined)

    # 大/開放空間合併：避免 LIVING & DINING 被錯拆成多塊
    skip_large_merge = fp_class.floorplan_type in {"open_large_space_weak_closed"}
    if skip_large_merge:
        large_rooms_merged_count = 0
        logger.info("pipeline: [7a/9] room_merge skipped for strict split mode type=%s", fp_class.floorplan_type)
    else:
        tiering_result, large_rooms_merged_count = merge_adjacent_large_candidates(
            tiering_result,
            main_mask_refined,
            (image.shape[0], image.shape[1]),
            floorplan_type=fp_class.floorplan_type,
        )
    ctx.large_rooms_merged_count = large_rooms_merged_count
    if large_rooms_merged_count > 0:
        ctx.large_space_candidates_count = len(tiering_result.large_space_rooms)
        logger.info("pipeline: [7a/9] room_merge large_rooms_merged_count=%d large_after=%d", large_rooms_merged_count, ctx.large_space_candidates_count)

    # 房間填滿：在 polygon 轉換前做 grow，讓候選貼滿牆體邊界
    # Production refactor: 使用 bridged_wall_map 若可用，否則沿用 preprocess
    import cv2
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
    wall_structure = (
        bridged_wall_map
        if bridged_wall_map is not None and bridged_wall_map.size > 0
        else preprocess_for_structure_for_splitter_by_type(gray, floorplan_type=fp_class.floorplan_type)
    )
    wall_structure = _apply_wall_body_constraint(wall_structure)
    wall_structure = _build_topology_wall_map(wall_structure)
    tiering_result, fill_stats, fill_gate, fill_stats_by_idx = fill_room_candidates_from_tiered(
        tiering_result,
        main_mask_refined,
        wall_structure,
        (image.shape[0], image.shape[1]),
        strict_wall_block=(fp_class.floorplan_type in {"clean_labeled_floorplan", "open_large_space_weak_closed"}),
        competitive_claim=(fp_class.floorplan_type in {"clean_labeled_floorplan", "open_large_space_weak_closed"}),
    )
    clip_tiering_result_masks(tiering_result, main_mask_refined)
    ctx.filled_room_count = len(fill_stats)
    ctx.fill_growth_pixels = sum(s.growth_px for s in fill_stats)
    ctx.fill_stopped_by_wall_count = sum(s.stopped_by_wall for s in fill_stats)
    ctx.fill_stopped_by_neighbour_count = sum(s.stopped_by_neighbour for s in fill_stats)
    ctx.fill_stopped_by_body_boundary = sum(getattr(s, "stopped_by_body_boundary", 0) for s in fill_stats)
    ctx.fill_pixels_clipped_to_body = sum(getattr(s, "pixels_clipped_to_body_final", 0) for s in fill_stats)
    ctx.door_closing_strength = get_door_closing_strength_for_type(fp_class.floorplan_type)
    ctx.text_suppression_enabled = True
    logger.info(
        "pipeline: [7b/9] room_fill filled=%d growth_px=%d stopped_wall~%d stopped_neighbour~%d "
        "stopped_body_boundary~%d clipped_to_body_px~%d",
        ctx.filled_room_count,
        ctx.fill_growth_pixels,
        ctx.fill_stopped_by_wall_count,
        ctx.fill_stopped_by_neighbour_count,
        ctx.fill_stopped_by_body_boundary,
        ctx.fill_pixels_clipped_to_body,
    )

    main_area = int(np.sum(main_mask_refined > 0)) if main_mask_refined is not None else 1
    semantic_results = run_semantic_analysis(
        tiered_candidates=tiering_result.strong_closed_rooms
        + tiering_result.large_space_rooms
        + tiering_result.small_space_rooms,
        fill_stats_by_idx=fill_stats_by_idx,
        main_area=main_area,
        image_size=(image.shape[0], image.shape[1]),
    )

    tiered_candidates = (
        tiering_result.strong_closed_rooms
        + tiering_result.large_space_rooms
        + tiering_result.small_space_rooms
    )
    high_confidence_polygons: list = []
    low_confidence_polygons: list = []
    dropped_list: list = []
    if tiered_candidates:
        v_tiered = validate_room_candidates_tiered(
            tiered_candidates,
            (image.shape[0], image.shape[1]),
            main_mask=main_mask_refined,
            semantic_results=semantic_results,
            floorplan_type=fp_class.floorplan_type,
        )
        main_rooms_tr = v_tiered.high_confidence_rooms  # room_layer=main
        auxiliary_spaces_tr = v_tiered.low_confidence_rooms  # room_layer=auxiliary
        poly_clip_removed = 0.0
        for _tr in main_rooms_tr + auxiliary_spaces_tr:
            p0 = _tr.polygon
            if p0 is None or p0.is_empty:
                continue
            cp = clip_polygon_to_main_body_raster(p0, main_mask_refined)
            if cp is not None:
                if p0.area > 0:
                    poly_clip_removed += max(0.0, float(p0.area - cp.area))
                _tr.polygon = cp
            else:
                cp2 = clip_polygon_to_main_body_raster(p0, main_mask_refined, min_area_px=100.0)
                _tr.polygon = cp2 if cp2 is not None else p0
        high_confidence_polygons = [r.polygon for r in main_rooms_tr]
        low_confidence_polygons = [r.polygon for r in auxiliary_spaces_tr]
        valid_polygons = high_confidence_polygons + low_confidence_polygons
        ctx.polygon_clip_area_removed_approx = poly_clip_removed
        tiered_valid_rooms = main_rooms_tr + auxiliary_spaces_tr
        main_rooms = high_confidence_polygons
        auxiliary_spaces = low_confidence_polygons
        unresolved_areas = tiering_result.unresolved_polygons
        ctx.high_confidence_rooms_count = len(high_confidence_polygons)
        ctx.low_confidence_rooms_count = len(low_confidence_polygons)
        ctx.dropped_room_candidates_count = len(v_tiered.dropped)
        ctx.dropped_reasons_summary = ctx.dropped_reasons_summary or {}
        ctx.dropped_count_by_reason = v_tiered.dropped_count_by_reason
        for d in v_tiered.dropped:
            ctx.dropped_reasons_summary[d.reason] = ctx.dropped_reasons_summary.get(d.reason, 0) + 1
        dropped_list = v_tiered.dropped
        # 語義分流統計：保留的房間中各 semantic_size_role 數量
        medium_kept = small_kept = open_kept = 0
        for tr in tiered_valid_rooms:
            sr = semantic_results[tr.index] if semantic_results and tr.index < len(semantic_results) else None
            role = getattr(sr, "semantic_size_role", None) if sr else None
            if role == "medium_room_candidate":
                medium_kept += 1
            elif role == "small_room_candidate":
                small_kept += 1
            elif role == "open_area_candidate":
                open_kept += 1
        ctx.medium_rooms_kept_count = medium_kept
        ctx.small_rooms_kept_count = small_kept
        ctx.open_areas_kept_count = open_kept
        logger.info(
            "pipeline: [8/9] room_validator_tiered high=%d low=%d dropped=%d reasons=%s medium_kept=%d small_kept=%d open_kept=%d",
            ctx.high_confidence_rooms_count, ctx.low_confidence_rooms_count,
            len(v_tiered.dropped), ctx.dropped_count_by_reason, medium_kept, small_kept, open_kept,
        )
    else:
        # fallback: 無 tiered 候選時用原 validator
        logger.info("pipeline: [8/9] no tiered_candidates, using fallback validator")
        polygons_raw = masks_to_polygons(
            room_masks,
            is_verify_mode=False,
            disable_aggressive_filter=True,
        ) if room_masks else []
        v_fb = validate_room_candidates(
            polygons_raw,
            (image.shape[0], image.shape[1]),
            main_mask=main_mask_refined,
        )
        valid_polygons = [polygons_raw[i] for i in v_fb.valid_indices]
        valid_polygons, pm_fb = clip_polygons_list_to_body(valid_polygons, main_mask_refined)
        ctx.polygon_clip_area_removed_approx = float(
            getattr(ctx, "polygon_clip_area_removed_approx", 0) or 0
        ) + float(pm_fb.get("approx_area_removed_outside_body", 0))
        high_confidence_polygons = list(valid_polygons)
        low_confidence_polygons = []
        main_rooms = []
        auxiliary_spaces = []
        tiered_valid_rooms = []
        unresolved_areas = []
        ctx.high_confidence_rooms_count = len(valid_polygons)
        ctx.low_confidence_rooms_count = 0
        ctx.dropped_room_candidates_count = len(v_fb.dropped)
        dropped_list = v_fb.dropped
        tiered_valid_rooms = []
        for d in v_fb.dropped:
            ctx.dropped_reasons_summary[d.reason] = ctx.dropped_reasons_summary.get(d.reason, 0) + 1
        logger.info("pipeline: [8/9] room_validator fallback valid=%d dropped=%d", len(valid_polygons), len(v_fb.dropped))
        unresolved_areas = tiering_result.unresolved_polygons

    ctx.valid_rooms_count = len(valid_polygons)
    _main_px_guard = int(np.sum(main_mask_refined > 0)) if main_mask_refined is not None else 1
    _unreliable, _warn = evaluate_body_leakage_guard(
        valid_rooms_count=len(valid_polygons),
        masks_clip_stats=split_domain_stats,
        polygon_clip_meta={"approx_area_removed_outside_body": ctx.polygon_clip_area_removed_approx},
        fill_body_stops=ctx.fill_stopped_by_body_boundary,
        main_area=_main_px_guard,
    )
    ctx.segmentation_unreliable_due_to_body_leakage = _unreliable
    ctx.segmentation_body_leakage_warning = _warn
    logger.info(
        "pipeline: [9/9] run_unified_pipeline_verify DONE valid=%d high=%d low=%d unresolved=%d body_leakage_unreliable=%s",
        len(valid_polygons),
        ctx.high_confidence_rooms_count,
        ctx.low_confidence_rooms_count,
        ctx.unresolved_area_count,
        ctx.segmentation_unreliable_due_to_body_leakage,
    )
    door_boxes_xyxy: list[tuple[int, int, int, int]] = []
    if bool(close_doors) and get_use_yolo_door_detector():
        door_boxes_xyxy = detect_doors_yolo(
            image,
            model_path=get_yolo_door_model_path(),
            conf_threshold=get_yolo_door_conf_threshold(),
        )

    # Run door postfix once on combined rooms so door-side assignment can see
    # both sides even when they belong to different confidence tiers.
    high_count_before_postfix = len(high_confidence_polygons)
    combined_polygons = list(high_confidence_polygons) + list(low_confidence_polygons)
    combined_polygons, postfix_meta = apply_polygon_postfix_for_doors(
        combined_polygons,
        image.shape[:2],
        close_doors=bool(close_doors),
        floorplan_type=fp_class.floorplan_type,
        door_boxes_xyxy=door_boxes_xyxy,
        main_mask=main_mask_refined,
        image_gray=gray,
        door_assignment_mode=door_assignment_mode,
    )
    high_confidence_polygons = combined_polygons[:high_count_before_postfix]
    low_confidence_polygons = combined_polygons[high_count_before_postfix:]
    # Hard safety gate: after door assignment/bridging, clip polygons again to main body
    # to prevent any door-induced outward protrusions from entering area calculation.
    if main_mask_refined is not None and main_mask_refined.size > 0:
        high_confidence_polygons, pm_post_high = clip_polygons_list_to_body(high_confidence_polygons, main_mask_refined)
        low_confidence_polygons, pm_post_low = clip_polygons_list_to_body(low_confidence_polygons, main_mask_refined)
        ctx.polygon_clip_area_removed_approx = float(
            getattr(ctx, "polygon_clip_area_removed_approx", 0) or 0
        ) + float(pm_post_high.get("approx_area_removed_outside_body", 0)) + float(
            pm_post_low.get("approx_area_removed_outside_body", 0)
        )
    door_closure_overlay_mask = postfix_meta.get("door_closure_overlay_mask")
    valid_polygons = high_confidence_polygons + low_confidence_polygons
    postfix_polygon_meta = {
        "applied": bool(postfix_meta.get("applied")),
        "strategy": "polygon_postfix_yolo_guided_v1" if close_doors else "polygon_postfix_v1",
        "total_polygons": int(len(valid_polygons)),
        "changed_polygons": int(postfix_meta.get("changed_polygons", 0)),
        "door_candidates": int(len(door_boxes_xyxy)),
        "door_guided_patches": int(postfix_meta.get("door_guided_patches", 0)),
        "door_bridge_line_count": int(postfix_meta.get("door_bridge_line_count", 0)),
        "door_bridge_segments": list(postfix_meta.get("door_bridge_segments", [])),
        "door_symbol_cut_polygons": int(postfix_meta.get("door_symbol_cut_polygons", 0)),
        "door_area_assigned_count": int(postfix_meta.get("door_area_assigned_count", 0)),
        "door_area_unresolved_count": int(postfix_meta.get("door_area_unresolved_count", 0)),
        "rejected_by_one_side_touch": int(postfix_meta.get("rejected_by_one_side_touch", 0)),
        "rejected_by_outside_normal": int(postfix_meta.get("rejected_by_outside_normal", 0)),
        "door_facing_fallback_count": int(postfix_meta.get("door_facing_fallback_count", 0)),
        "door_facing_symbol_used_count": int(postfix_meta.get("door_facing_symbol_used_count", 0)),
        "door_side_pair_rule_count": int(postfix_meta.get("door_side_pair_rule_count", 0)),
        "door_connectivity_rule_count": int(postfix_meta.get("door_connectivity_rule_count", 0)),
        "door_seed_claim_rule_count": int(postfix_meta.get("door_seed_claim_rule_count", 0)),
        "door_ab_rule_count": int(postfix_meta.get("door_ab_rule_count", 0)),
        "door_cluster_small_room_rule_count": int(postfix_meta.get("door_cluster_small_room_rule_count", 0)),
        "door_exterior_skipped_count": int(postfix_meta.get("door_exterior_skipped_count", 0)),
        "door_bridge_hint_rule_count": int(postfix_meta.get("door_bridge_hint_rule_count", 0)),
        "ocr_remap_applied": False,
    }
    _yolo_doors = int(len(door_boxes_xyxy) if close_doors else 0)
    _bridge_lines = int(postfix_polygon_meta.get("door_bridge_line_count", 0) if close_doors else 0)
    _effective_closures = int(postfix_polygon_meta.get("door_guided_patches", 0) if close_doors else 0)

    door_meta = {
        "enabled": bool(close_doors),
        "strategy": "polygon_postfix_yolo_guided_v1" if close_doors else "disabled",
        "closure_strategy_configured": door_strategy_configured,
        "closure_strategy_runtime": door_strategy_runtime if close_doors else "disabled",
        "candidate_count": _yolo_doors,
        "bridged_count": _bridge_lines,
        "door_symbol_count": _yolo_doors,
        "effective_closed_openings": _effective_closures,
        "yolo_detected_doors": _yolo_doors,
        "door_area_assigned_count": int(postfix_polygon_meta.get("door_area_assigned_count", 0) if close_doors else 0),
        "door_area_unresolved_count": int(postfix_polygon_meta.get("door_area_unresolved_count", 0) if close_doors else 0),
        "rejected_by_one_side_touch": int(postfix_polygon_meta.get("rejected_by_one_side_touch", 0) if close_doors else 0),
        "rejected_by_outside_normal": int(postfix_polygon_meta.get("rejected_by_outside_normal", 0) if close_doors else 0),
        "door_facing_fallback_count": int(postfix_polygon_meta.get("door_facing_fallback_count", 0) if close_doors else 0),
        "door_facing_symbol_used_count": int(postfix_polygon_meta.get("door_facing_symbol_used_count", 0) if close_doors else 0),
        "door_side_pair_rule_count": int(postfix_polygon_meta.get("door_side_pair_rule_count", 0) if close_doors else 0),
        "door_connectivity_rule_count": int(postfix_polygon_meta.get("door_connectivity_rule_count", 0) if close_doors else 0),
        "door_seed_claim_rule_count": int(postfix_polygon_meta.get("door_seed_claim_rule_count", 0) if close_doors else 0),
        "door_ab_rule_count": int(postfix_polygon_meta.get("door_ab_rule_count", 0) if close_doors else 0),
        "door_cluster_small_room_rule_count": int(postfix_polygon_meta.get("door_cluster_small_room_rule_count", 0) if close_doors else 0),
        "door_exterior_skipped_count": int(postfix_polygon_meta.get("door_exterior_skipped_count", 0) if close_doors else 0),
        "door_bridge_hint_rule_count": int(postfix_polygon_meta.get("door_bridge_hint_rule_count", 0) if close_doors else 0),
        "rejected_corridor_count": int(door_rejected_corridor_count if close_doors else 0),
        "rejected_uncertain_count": int(door_rejected_uncertain_count if close_doors else 0),
        "legacy_strategy": "selective_gap_bridging_v1",
    }
    if close_doors and door_shadow_v2_meta is not None:
        door_meta["shadow_v2"] = door_shadow_v2_meta
    closed_wall_mask_meta = {
        "applied": bool(close_doors),
        "source": "closed_wall_mask_legacy" if close_doors else "legacy_wall_mask",
        "legacy": True,
    }
    closed_wall_mask_out = closed_wall_mask_latest if close_doors else None
    return {
        "main_mask": main_mask_refined,
        "room_candidates": room_masks,
        "valid_rooms": valid_polygons,
        "polygons": valid_polygons,
        "high_confidence_rooms": high_confidence_polygons,
        "low_confidence_rooms": low_confidence_polygons,
        "unresolved_or_open_area": tiering_result.unresolved_or_open_area,
        "unresolved_polygons": tiering_result.unresolved_polygons,
        "main_rooms": main_rooms,
        "auxiliary_spaces": auxiliary_spaces,
        "unresolved_areas": unresolved_areas,
        "semantic_results": semantic_results,
        "tiered_valid_rooms": tiered_valid_rooms,
        "context": ctx,
        "image": image,
        "resize_scale": resize_scale,
        "dropped_reasons": dropped_list,
        "door_closure_meta": door_meta,
        "postfix_polygon_meta": postfix_polygon_meta,
        "closed_wall_mask_meta": closed_wall_mask_meta,
        "closed_wall_mask": closed_wall_mask_out,
        "door_closure_overlay_mask": door_closure_overlay_mask,
    }


def _count_semantic_roles(rooms_list: list) -> dict[str, int]:
    """統計 rooms 中各 semantic_size_role 數量。"""
    counts: dict[str, int] = {}
    for r in rooms_list:
        role = getattr(r, "semantic_size_role", None) or "none"
        counts[role] = counts.get(role, 0) + 1
    return counts


def run_unified_pipeline_production(
    image_bgr: np.ndarray,
    max_side: int = PIPELINE_RESIZE_MAX_SIDE,
    device: str | None = None,
    total_area: float | None = None,
    unit: str = "sqft",
    close_doors: bool = True,
    door_assignment_mode: str = "bridge",
) -> dict[str, Any]:
    """
    production_mode：復用 verify 主幹，在 valid_rooms 之後執行 OCR 房間名、比例分配面積。
    面積由 total_area 比例分配，不依賴 OCR 比例尺。
    """
    logger.info("pipeline: run_unified_pipeline_production START max_side=%d total_area=%s unit=%s (verify + OCR names + proportional area)", max_side, total_area, unit)
    verify_out = run_unified_pipeline_verify(
        image_bgr,
        max_side=max_side,
        device=device,
        close_doors=close_doors,
        door_assignment_mode=door_assignment_mode,
    )
    ctx: PipelineContext = verify_out["context"]
    ctx.chinese_label_support_enabled = True
    polygons = verify_out["valid_rooms"]
    high_confidence_polygons = verify_out.get("high_confidence_rooms", [])
    low_confidence_polygons = verify_out.get("low_confidence_rooms", [])
    high_count = len(high_confidence_polygons)
    semantic_results = verify_out.get("semantic_results", [])
    tiered_valid_rooms = verify_out.get("tiered_valid_rooms", [])
    image = verify_out["image"]
    postfix_polygon_meta = dict(verify_out.get("postfix_polygon_meta") or {})

    if not polygons:
        logger.info("pipeline: run_unified_pipeline_production no valid_rooms, skip OCR/area")
        return {
            **verify_out,
            "rooms_list": [],
            "total_sqft": 0.0,
            "total_ping": 0.0,
            "scale_for_area": 0.0,
            "scale_missing": True,
            "total_area_input": None,
            "area_source": None,
            "main_rooms": [],
            "auxiliary_spaces": [],
            "open_areas": [],
            "fragment_candidates": [],
            "unresolved_areas": [],
        }

    from app.services.ocr_scale import extract_room_names
    from app.services.area_calculator import compute_proportional_area

    logger.info("pipeline: [OCR] extract_room_names (names only, no scale) polygons=%d", len(polygons))
    room_names, ocr_detected_labels = extract_room_names(image, polygons)
    if postfix_polygon_meta:
        postfix_polygon_meta["ocr_remap_applied"] = bool(close_doors and len(polygons) > 0)
    ctx.ocr_names_matched_count = sum(1 for n in room_names if n and not n.startswith("Room "))
    logger.info("pipeline: OCR_names_matched=%d names=%s", ctx.ocr_names_matched_count, room_names[:5] if len(room_names) > 5 else room_names)

    from app.services.pipeline.utils import (
        enforce_unique_room_labels,
        merge_same_name_polygons,
        post_merge_semantic_absorb,
        prune_artifact_room_candidates,
    )
    from app.services.naming.lexicon import (
        HINT_BEDROOM,
        HINT_KITCHEN,
        HINT_LIVING_DINING,
        apply_lexicon_to_semantic,
        canonicalize_room_display_name,
        correct_ocr_display_name,
        localize_room_display_name,
        match_room_name_to_lexicon,
        maybe_upgrade_living_to_living_dining,
    )

    # Canonicalize OCR names before duplicate-name merge, so numbering uses stable labels
    # (e.g., BED/BEDROOM -> BED RM, MASTER -> MASTER BED RM).
    room_names = [canonicalize_room_display_name(n) or (n or "") for n in room_names]
    polygons, room_names, merge_first_indices = merge_same_name_polygons(polygons, room_names)
    ctx.chinese_label_support_enabled = True

    def _semantic_for_merged_room(merged_idx: int) -> object | None:
        if not tiered_valid_rooms or not semantic_results or merged_idx >= len(merge_first_indices):
            return None
        orig_idx = merge_first_indices[merged_idx]
        if orig_idx >= len(tiered_valid_rooms):
            return None
        tiered_idx = tiered_valid_rooms[orig_idx].index
        if tiered_idx >= len(semantic_results):
            return None
        return semantic_results[tiered_idx]

    ctx.ocr_executed_room_count = len(polygons)
    total_area_val = float(total_area) if total_area is not None and total_area > 0 else 0.0
    area_results = compute_proportional_area(polygons, total_area_val, unit or "sqft") if total_area_val > 0 else []
    area_source = "proportional_from_total_area" if total_area_val > 0 else None
    ctx.area_executed_room_count = len(polygons)
    ctx.area_source_summary = {area_source or "none": len(polygons)} if area_source else {}
    logger.info("pipeline: area proportional_from_total_area=%s total_area=%.2f unit=%s", bool(total_area_val > 0), total_area_val, unit)

    # Compute display names first, then enforce selected labels as globally unique.
    # This suppresses split-label artifacts (e.g., duplicated BED RM / LIVING & DINING).
    display_names: list[str] = []
    for i, _geom in enumerate(polygons):
        ar = area_results[i] if i < len(area_results) else {"area_sqft": 0.0, "area_ping": 0.0, "area": None, "area_ratio": None}
        sr = _semantic_for_merged_room(i)
        dn = correct_ocr_display_name(room_names[i]) or room_names[i]
        dn = maybe_upgrade_living_to_living_dining(
            dn,
            ocr_detected_labels,
            ar.get("area_ratio"),
            getattr(sr, "semantic_size_role", None) if sr else None,
        )
        display_names.append(dn)

    def _is_kitchen_label(n: str | None) -> bool:
        u = (n or "").strip().upper()
        return u in {"KIT", "KITCHEN", "厨房", "廚房"}

    def _has_living_dining_evidence(labels: list[str] | None) -> bool:
        if not labels:
            return False
        joined = " ".join((x or "") for x in labels).upper()
        zh = (
            ("客飯廳" in joined)
            or ("客饭厅" in joined)
            or ("客餐廳" in joined)
            or ("客餐厅" in joined)
            or ("飯廳" in joined)
            or ("饭厅" in joined)
            or ("餐廳" in joined)
            or ("餐厅" in joined)
            or (("客廳" in joined or "客厅" in joined) and ("飯廳" in joined or "饭厅" in joined or "餐廳" in joined or "餐厅" in joined))
        )
        en = ("LIVING" in joined) or ("DINING" in joined) or ("LIVING & DINING" in joined)
        return zh or en

    def _count_hint_labels(labels: list[str] | None, target_hint: str) -> int:
        if not labels:
            return 0
        c = 0
        for t in labels:
            lex = match_room_name_to_lexicon((t or "").strip())
            if lex is not None and getattr(lex, "hint", None) == target_hint:
                c += 1
        return c

    def _estimate_non_master_bedroom_quota(labels: list[str] | None) -> int | None:
        """
        Estimate how many non-master bedrooms are supported by OCR evidence.
        Used as a guard when MASTER exists but BED RM labels are over-produced.
        """
        if not labels:
            return None
        ups = [(t or "").strip().upper() for t in labels if (t or "").strip()]
        if not ups:
            return None
        has_master = any(("MASTER" in t and "BED" in t) or ("主人" in t) for t in ups)
        if not has_master:
            return None
        def _is_bed_evidence(t: str) -> bool:
            return ("BED RM" in t) or ("BEDROOM" in t) or ("睡房" in t)

        bed_token_count = sum(1 for t in ups if t == "BED")
        bed_phrase_count = sum(1 for t in ups if _is_bed_evidence(t))
        # Chinese OCR can output master as standalone "主人", which is master evidence
        # but not counted by generic bedroom phrase rules. In that case we need to
        # add one bedroom-equivalent slot, otherwise quota is underestimated.
        master_count = sum(1 for t in ups if ("MASTER" in t and "BED" in t) or ("主人" in t))
        master_already_in_bed_evidence = any(
            _is_bed_evidence(t) and (("MASTER" in t) or ("主人" in t))
            for t in ups
        )
        evidence_count = max(bed_token_count, bed_phrase_count)
        if master_count > 0 and not master_already_in_bed_evidence:
            evidence_count += 1
        # Keep at least 1 non-master bedroom if master exists.
        # Subtract one slot for master bedroom itself from generic BED evidence.
        quota = max(1, min(3, evidence_count - 1 if evidence_count > 0 else 1))
        return quota

    def _prefer_chinese_display(labels: list[str] | None) -> bool:
        if not labels:
            return False
        for t in labels:
            s = (t or "").strip()
            if any("\u3400" <= ch <= "\u9fff" for ch in s):
                return True
        return False

    def _is_room_n_name(name: str | None) -> bool:
        s = (name or "").strip()
        if not s.startswith("Room "):
            return False
        suffix = s[5:].strip()
        return bool(suffix.isdigit())

    def _is_zh_or_en_name(name: str | None) -> bool:
        s = (name or "").strip()
        if not s:
            return False
        if _is_room_n_name(s):
            return True
        has_zh = any(("\u3400" <= ch <= "\u9fff") for ch in s)
        has_en = any((("a" <= ch <= "z") or ("A" <= ch <= "Z")) for ch in s)
        return has_zh or has_en

    # Kitchen area prior: kitchen label should not dominate open living/dining area.
    # If kitchen-like room is oversized and OCR has living/dining evidence, demote to living-dining.
    if _has_living_dining_evidence(ocr_detected_labels):
        kitchen_idxs = [i for i, n in enumerate(display_names) if _is_kitchen_label(n)]
        if kitchen_idxs:
            ratios = [float((area_results[i].get("area_ratio") or 0.0)) if i < len(area_results) else 0.0 for i in kitchen_idxs]
            keep_i = kitchen_idxs[int(np.argmin(ratios))] if kitchen_idxs else -1
            for i, r in zip(kitchen_idxs, ratios):
                if r > 0.35 and i != keep_i:
                    display_names[i] = "客飯廳"
            # Single kitchen but oversized: very likely swallowed living area.
            if len(kitchen_idxs) == 1 and ratios[0] > 0.35:
                display_names[kitchen_idxs[0]] = "客飯廳"
    bedroom_ocr_count = _count_hint_labels(ocr_detected_labels, HINT_BEDROOM)
    kitchen_ocr_count = _count_hint_labels(ocr_detected_labels, HINT_KITCHEN)
    unique_targets = {"LIVING & DINING"}
    # If OCR clearly has multiple bedrooms, do not force BED RM global uniqueness.
    if bedroom_ocr_count <= 1:
        unique_targets.add("BED RM")
    # Kitchen evidence is usually single-label. If OCR only sees <=1 kitchen label,
    # keep just one kitchen-like room and demote kitchen fragments to Room N.
    if kitchen_ocr_count <= 1:
        unique_targets.update({"廚房", "厨房", "KIT", "KITCHEN"})

    display_names_before_unique = list(display_names)
    display_names = enforce_unique_room_labels(
        polygons,
        display_names,
        unique_labels=unique_targets,
    )

    # Bedroom fallback: when OCR has >=2 bedroom labels but only one BED RM remains,
    # promote one unnamed medium/small room back to bedroom to avoid "bed merged to living".
    if bedroom_ocr_count >= 2:
        bed_named = [
            i for i, n in enumerate(display_names)
            if (n or "").strip().upper().startswith("BED RM")
        ]
        need_extra = max(0, min(2, bedroom_ocr_count) - len(bed_named))
        if need_extra > 0:
            cands: list[tuple[int, float, int]] = []
            for i, n in enumerate(display_names):
                if not (n or "").strip().startswith("Room "):
                    continue
                sr_i = _semantic_for_merged_room(i)
                role = getattr(sr_i, "semantic_size_role", None) if sr_i else None
                if role not in {"medium_room_candidate", "small_room_candidate"}:
                    continue
                ratio = float((area_results[i].get("area_ratio") or 0.0)) if i < len(area_results) else 0.0
                if ratio > 0.12:
                    continue
                role_rank = 0 if role == "medium_room_candidate" else 1
                cands.append((role_rank, -ratio, i))
            cands.sort()
            next_idx = len(bed_named) + 1
            promoted: list[int] = []
            for _rk, _nr, i in cands[:need_extra]:
                display_names[i] = "BED RM" if next_idx <= 1 else f"BED RM {next_idx}"
                next_idx += 1
                promoted.append(i)
            if promoted:
                logger.info(
                    "pipeline: bedroom fallback promoted_from_room_n=%s bedroom_ocr_count=%d",
                    promoted,
                    bedroom_ocr_count,
                )

    # MASTER/BED separation guard:
    # when MASTER evidence exists, cap non-master BED RM labels by OCR-supported quota.
    # This prevents false "BED RM 3" style spill regions from bypassing uniqueness logic.
    bed_quota = _estimate_non_master_bedroom_quota(ocr_detected_labels)
    if bed_quota is not None:
        bed_idxs = [
            i for i, n in enumerate(display_names)
            if (n or "").strip().upper().startswith("BED RM")
        ]
        if len(bed_idxs) > bed_quota:
            scored = []
            for i in bed_idxs:
                ratio = float((area_results[i].get("area_ratio") or 0.0)) if i < len(area_results) else 0.0
                sr_i = _semantic_for_merged_room(i)
                role = getattr(sr_i, "semantic_size_role", None) if sr_i else None
                role_rank = 0 if role == "medium_room_candidate" else 1
                scored.append((role_rank, -ratio, i))
            scored.sort()
            keep = {i for _rk, _nr, i in scored[:bed_quota]}
            demoted: list[int] = []
            for i in bed_idxs:
                if i in keep:
                    continue
                display_names[i] = f"Room {i + 1}"
                demoted.append(i)
            if demoted:
                logger.info(
                    "pipeline: master-bed separation guard quota=%d kept=%s demoted=%s",
                    bed_quota,
                    sorted(list(keep)),
                    demoted,
                )
    # Protect demoted Room N fragments from incorrect cross-category absorb.
    protected_room_n_indices_living: set[int] = set()
    protected_room_n_indices_master: set[int] = set()
    for i, (before, after) in enumerate(zip(display_names_before_unique, display_names)):
        b = (before or "").strip().upper()
        a = (after or "").strip()
        if b.startswith("BED RM") and a.startswith("Room "):
            protected_room_n_indices_living.add(i)
        if b.startswith("LIVING & DINING") and a.startswith("Room "):
            protected_room_n_indices_master.add(i)
    polygons, display_names, merge_first_indices = post_merge_semantic_absorb(
        polygons,
        display_names,
        merge_first_indices,
        protected_room_n_indices_living=protected_room_n_indices_living,
        protected_room_n_indices_master=protected_room_n_indices_master,
        floorplan_type=getattr(ctx, "floorplan_type", None),
        hard_boundary_mode=(getattr(ctx, "floorplan_type", None) in {"clean_labeled_floorplan", "open_large_space_weak_closed"}),
    )
    semantic_roles_after = []
    for i in range(len(polygons)):
        sr_i = _semantic_for_merged_room(i)
        semantic_roles_after.append(getattr(sr_i, "semantic_size_role", None) if sr_i else None)
    polygons, display_names, merge_first_indices = prune_artifact_room_candidates(
        polygons,
        display_names,
        merge_first_indices,
        semantic_roles=semantic_roles_after,
        main_mask=verify_out.get("main_mask"),
    )
    # Final naming guard: unsupported-script labels (neither zh nor en) are
    # converted to Room N fallback for stable downstream UX.
    unsupported_script_demoted: list[tuple[int, str]] = []
    for i, nm in enumerate(display_names):
        if _is_zh_or_en_name(nm):
            continue
        unsupported_script_demoted.append((i, nm or ""))
        display_names[i] = f"Room {i + 1}"
    if unsupported_script_demoted:
        logger.info(
            "pipeline: unsupported-script labels demoted to Room N: %s",
            unsupported_script_demoted,
        )
    ctx.ocr_executed_room_count = len(polygons)
    area_results = compute_proportional_area(polygons, total_area_val, unit or "sqft") if total_area_val > 0 else []
    ctx.area_executed_room_count = len(polygons)
    ctx.area_source_summary = {area_source or "none": len(polygons)} if area_source else {}
    prefer_zh_display = _prefer_chinese_display(ocr_detected_labels)

    rooms_list = []
    total_sqft, total_ping = 0.0, 0.0
    area_reliable_flag = total_area_val > 0
    main_rooms_idx: list[int] = []
    matched_zh_count = 0
    matched_en_count = 0
    lexicon_hits: list[int] = []
    hint_counts: dict[str, int] = {}
    auxiliary_spaces_idx: list[int] = []
    open_areas_idx: list[int] = []
    fragment_candidates_idx: list[int] = []
    unresolved_areas_idx: list[int] = []

    from app.services.pipeline.utils import (
        geom_to_coords_for_room,
        simplify_polygon_to_vector,
        compute_wall_segments,
    )

    # Phase 6+7: pre-compute orthogonalized polygons for each room
    # (used for both vector_region display and wall segment computation — ensures consistency)
    _ortho_polygons: list = []
    for _p in polygons:
        try:
            _vr_tmp = simplify_polygon_to_vector(_p)
            if _vr_tmp and len(_vr_tmp.get("coordinates", [])) >= 4:
                from shapely.geometry import Polygon as _OrthoP
                _op = _OrthoP(_vr_tmp["coordinates"]).buffer(0)
                _ortho_polygons.append(_op if not _op.is_empty and _op.is_valid else _p)
            else:
                _ortho_polygons.append(_p)
        except Exception:
            _ortho_polygons.append(_p)

    # Phase 7 – T047: pre-compute wall segments from ORTHOGONALIZED polygons
    # Using orthogonalized polygons ensures wall segment coords match the SVG display.
    # pixel_to_unit_scale = sqrt(total_area_real / total_area_px) gives 1D linear scale
    _wall_segs_by_room: list[list[dict]] = []
    try:
        _total_area_val = total_area if total_area and total_area > 0 else None
        if _total_area_val and _ortho_polygons:
            _total_poly_area_px = sum(float(getattr(g, "area", 0.0)) for g in _ortho_polygons)
            if _total_poly_area_px > 0:
                _px_to_unit_scale = float(np.sqrt(_total_area_val / _total_poly_area_px))
                _length_unit = unit or "sqft"
                _room_names_for_wall = [
                    display_names[j] if j < len(display_names) else f"Room {j}"
                    for j in range(len(_ortho_polygons))
                ]
                _wall_segs_by_room = compute_wall_segments(
                    _ortho_polygons,
                    pixel_to_unit_scale=_px_to_unit_scale,
                    length_unit=_length_unit,
                    room_names=_room_names_for_wall,
                )
    except Exception as _e_wall:
        logger.debug("pipeline: wall segment pre-compute failed: %s", _e_wall)

    for i, geom in enumerate(polygons):
        ar = area_results[i] if i < len(area_results) else {"area_sqft": 0.0, "area_ping": 0.0, "area": None, "area_ratio": None}
        total_sqft += ar.get("area_sqft", 0.0)
        total_ping += ar.get("area_ping", 0.0)
        conf = 0.8 if area_reliable_flag else 0.5
        orig_idx = merge_first_indices[i] if i < len(merge_first_indices) else i
        is_high_conf = orig_idx < high_count
        area_rel = area_reliable_flag
        if not is_high_conf:
            conf = min(conf, 0.6)
        from app.schemas import RoomSchema
        room_layer = "main" if is_high_conf else "auxiliary"
        sr = _semantic_for_merged_room(i)
        base_display_name = display_names[i] if i < len(display_names) else (correct_ocr_display_name(room_names[i]) or room_names[i])
        display_name = localize_room_display_name(base_display_name, prefer_zh=prefer_zh_display) or base_display_name
        room_kw: dict = {
            "name": display_name,
            "room_index": i,
            "area_sqft": ar.get("area_sqft", 0.0),
            "area_ping": ar.get("area_ping", 0.0),
            "room_layer": room_layer,
            "polygon": geom_to_coords_for_room(geom),
            "area_value": ar.get("area"),
            "area_unit": unit or "sqft",
            "area_source": area_source,
            "area_reliable": area_rel,
            "confidence": conf,
        }
        if ar.get("area") is not None:
            room_kw["area"] = ar["area"]
        if ar.get("area_ratio") is not None:
            room_kw["area_ratio"] = ar["area_ratio"]
        # 010: OCR 名稱 → lexicon 映射（幾何為主、名稱為輔；僅加分不覆蓋）
        lex_match = match_room_name_to_lexicon(display_name)
        if lex_match:
            lexicon_hits.append(i)
            if lex_match.language == "zh":
                matched_zh_count += 1
            else:
                matched_en_count += 1
            hint_counts[lex_match.hint] = hint_counts.get(lex_match.hint, 0) + 1
            room_kw["predicted_room_type_hint"] = lex_match.hint
            room_kw["predicted_room_type_confidence"] = 0.7
            room_kw["matched_room_label_text"] = lex_match.matched_text
            room_kw["matched_room_label_language"] = lex_match.language
        # LIVING → LIVING & DINING 升級後補齊 lexicon 顯示與 hint
        raw_upper = (room_names[i] or "").strip().upper()
        if base_display_name == "LIVING & DINING" and raw_upper == "LIVING":
            room_kw["name"] = display_name
            room_kw["predicted_room_type_hint"] = HINT_LIVING_DINING
            room_kw["predicted_room_type_confidence"] = 0.75
            room_kw["matched_room_label_text"] = "客飯廳" if prefer_zh_display else "LIVING & DINING"
            room_kw["matched_room_label_language"] = "zh" if prefer_zh_display else "en"
            if i not in lexicon_hits:
                lexicon_hits.append(i)
                if prefer_zh_display:
                    matched_zh_count += 1
                else:
                    matched_en_count += 1
                hint_counts[HINT_LIVING_DINING] = hint_counts.get(HINT_LIVING_DINING, 0) + 1
        # RM → BED RM 顯示時補 matched_room_label
        if base_display_name == "BED RM" and raw_upper == "RM":
            room_kw["matched_room_label_text"] = "睡房" if prefer_zh_display else "BED RM"
            room_kw["predicted_room_type_hint"] = HINT_BEDROOM
            room_kw["predicted_room_type_confidence"] = 0.75

        # seed_source: geometric | label_centered | hybrid（僅 production 且用 seed 時才有）
        if ctx.label_seeds_merged and lex_match:
            room_kw["seed_source"] = "label_centered"
        elif ctx.label_seeds_merged:
            room_kw["seed_source"] = "hybrid"
        elif ctx.production_refactor_seeds_used:
            room_kw["seed_source"] = "geometric"
        else:
            room_kw["seed_source"] = None

        # Phase 6 – T045: vector_region (simplified polygon for FR-002/FR-004)
        try:
            vr = simplify_polygon_to_vector(geom)
            if vr is not None:
                from app.schemas import VectorRegionSchema
                room_kw["vector_region"] = VectorRegionSchema(**vr)
        except Exception as _e_vr:
            logger.debug("pipeline: vector_region simplification failed for room %d: %s", i, _e_vr)

        # Phase 7+8 – T047/T048: measurements (wall segment lengths + shared wall metadata)
        try:
            if i < len(_wall_segs_by_room):
                from app.schemas import RoomMeasurementsSchema, WallSegmentSchema
                raw_segs = _wall_segs_by_room[i]
                validated_segs = []
                for seg_dict in raw_segs:
                    try:
                        validated_segs.append(WallSegmentSchema(**seg_dict))
                    except Exception:
                        pass
                area_res_i = area_results[i] if i < len(area_results) else {}
                room_kw["measurements"] = RoomMeasurementsSchema(
                    area_real=area_res_i.get("area"),
                    area_unit=unit or "sqft",
                    wall_segments=validated_segs,
                )
        except Exception as _e_meas:
            logger.debug("pipeline: measurements assembly failed for room %d: %s", i, _e_meas)

        if sr is not None:
            sem_conf = sr.semantic_role_confidence
            if lex_match:
                sem_conf = apply_lexicon_to_semantic(sem_conf, lex_match)
            room_kw["semantic_size_role"] = sr.semantic_size_role
            room_kw["semantic_role_confidence"] = sem_conf
            room_kw["semantic_reason"] = sr.semantic_reason
            orig_idx = merge_first_indices[i]
            room_kw["tier_source"] = tiered_valid_rooms[orig_idx].tier if orig_idx < len(tiered_valid_rooms) else None
            room_kw["is_main_room_candidate"] = sr.is_main_room_candidate
            room_kw["is_auxiliary_candidate"] = sr.is_auxiliary_candidate
            room_kw["is_fragment_candidate"] = sr.is_fragment_candidate
            room_kw["is_open_area_candidate"] = sr.is_open_area_candidate
            room_kw["included_in_area_allocation"] = sr.included_in_area_allocation
            if sr.is_main_room_candidate:
                main_rooms_idx.append(i)
            elif sr.is_auxiliary_candidate:
                auxiliary_spaces_idx.append(i)
            elif sr.is_open_area_candidate:
                open_areas_idx.append(i)
            elif sr.is_fragment_candidate:
                fragment_candidates_idx.append(i)
            else:
                unresolved_areas_idx.append(i)
        rooms_list.append(RoomSchema(**room_kw))

    ctx.matched_zh_labels_count = matched_zh_count
    ctx.matched_en_labels_count = matched_en_count
    ctx.lexicon_hit_count = len(lexicon_hits)
    ctx.predicted_room_type_hint_counts = hint_counts
    logger.info(
        "pipeline: chinese_label_support enabled matched_zh=%d matched_en=%d lexicon_hits=%d hint_counts=%s",
        matched_zh_count, matched_en_count, len(lexicon_hits), hint_counts,
    )
    for idx in lexicon_hits:
        logger.info("pipeline: lexicon hit candidate[%d] name=%s", idx, room_names[idx] if idx < len(room_names) else "?")
    logger.info(
        "pipeline: run_unified_pipeline_production done rooms=%d total_sqft=%.2f total_ping=%.2f",
        len(rooms_list),
        total_sqft,
        total_ping,
    )
    return {
        **verify_out,
        "rooms_list": rooms_list,
        "total_sqft": total_sqft,
        "total_ping": total_ping,
        "scale_for_area": 0.0,
        "scale_missing": True,
        "total_area_input": total_area_val if total_area_val > 0 else None,
        "area_source": area_source,
        "polygons": polygons,
        "room_names": room_names,
        "ocr_detected_labels": ocr_detected_labels,
        "main_rooms": main_rooms_idx,
        "auxiliary_spaces": auxiliary_spaces_idx,
        "open_areas": open_areas_idx,
        "fragment_candidates": fragment_candidates_idx,
        "unresolved_areas": unresolved_areas_idx,
        "semantic_size_role_counts": _count_semantic_roles(rooms_list),
        "fragment_candidate_count": len(fragment_candidates_idx),
        "included_in_area_allocation_count": sum(1 for r in rooms_list if getattr(r, "included_in_area_allocation", False)),
        "chinese_label_support_enabled": ctx.chinese_label_support_enabled,
        "matched_zh_labels_count": ctx.matched_zh_labels_count,
        "matched_en_labels_count": ctx.matched_en_labels_count,
        "lexicon_hit_count": ctx.lexicon_hit_count,
        "predicted_room_type_hint_counts": ctx.predicted_room_type_hint_counts,
        "postfix_polygon_meta": postfix_polygon_meta or None,
    }
