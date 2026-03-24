"""Final room validation - filter fake rooms before OCR/area.
Room candidates -> validator -> valid rooms only -> then OCR/area/naming.

A+B+C 升級：支援分層輸出 high_confidence / low_confidence / dropped / unresolved。
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import Any, List

import numpy as np
from shapely.geometry import Polygon

from app.core.config import (
    get_room_edge_touch_threshold_px,
    get_room_max_area_ratio,
    get_room_max_edge_touches,
    get_room_max_valid_count,
    get_room_min_area_ratio,
    get_room_validator_aspect_max,
    get_min_bbox_width,
    get_min_bbox_height,
    get_min_short_side,
)

logger = logging.getLogger(__name__)

REASON_STRONG_CLOSED = "strong_closed"
REASON_LARGE_SPACE_KEPT = "large_space_kept"
REASON_SMALL_SPACE_KEPT = "small_space_kept"
REASON_UNRESOLVED_OPEN_AREA = "unresolved_open_area"
REASON_DROPPED_BOUNDARY_TOUCH = "dropped_boundary_touch"
REASON_DROPPED_TOO_SMALL = "dropped_too_small"
REASON_DROPPED_TOO_FRAGMENTED = "dropped_too_fragmented"
REASON_DROPPED_DOMINANT_GIANT = "dropped_dominant_giant"
REASON_DROPPED_ASPECT_RATIO = "dropped_aspect_ratio"
REASON_DROPPED_AREA_RATIO = "dropped_area_ratio"
REASON_DROPPED_EXCEED_MAX_COUNT = "dropped_exceed_max_count"


@dataclass
class DroppedCandidate:
    """單一被捨棄的候選及其原因。"""
    index: int
    reason: str
    detail: str = ""


@dataclass
class ValidationResult:
    """驗證結果。"""
    valid_indices: List[int]
    dropped: List[DroppedCandidate] = field(default_factory=list)
    scores: List[float] = field(default_factory=list)


@dataclass
class TieredRoomResult:
    """單一房間的分層結果。"""
    index: int
    polygon: Polygon
    tier: str
    confidence: str
    reason: str
    room_layer: str = "main"


@dataclass
class TieredValidationResult:
    """分層驗證結果。"""
    high_confidence_rooms: List[TieredRoomResult] = field(default_factory=list)
    low_confidence_rooms: List[TieredRoomResult] = field(default_factory=list)
    dropped: List[DroppedCandidate] = field(default_factory=list)
    dropped_count_by_reason: dict = field(default_factory=dict)


def _get_area_ratio(poly: Polygon, image_area: float) -> float:
    """面積占比。"""
    if image_area <= 0 or poly.is_empty:
        return 0.0
    return poly.area / image_area


def _count_edge_touches(poly: Polygon, img_w: int, img_h: int, threshold_px: int) -> int:
    """貼邊數：bbox 距離圖像邊緣在 threshold 內視為貼邊。"""
    if poly.is_empty:
        return 0
    bounds = poly.bounds
    return sum([
        bounds[0] <= threshold_px,
        bounds[2] >= img_w - threshold_px,
        bounds[1] <= threshold_px,
        bounds[3] >= img_h - threshold_px,
    ])


def _boundary_touch_filter(
    poly: Polygon,
    img_w: int,
    img_h: int,
    threshold_px: int,
    max_touches: int,
) -> tuple[bool, str]:
    """邊界接觸過濾：貼住 ≥ max_touches 條邊則視為整圖外框。"""
    if poly.is_empty or not poly.is_valid:
        return False, "invalid_polygon"
    touches = _count_edge_touches(poly, img_w, img_h, threshold_px)
    if touches >= max_touches:
        return False, f"edge_touches:{touches}"
    return True, ""


def _aspect_ratio_filter(poly: Polygon, max_aspect: float) -> tuple[bool, str]:
    """長寬比過濾：極端細長。"""
    if poly.is_empty:
        return False, "empty"
    bounds = poly.bounds
    bw = bounds[2] - bounds[0]
    bh = bounds[3] - bounds[1]
    if bw < 1 or bh < 1:
        return False, "too_narrow"
    aspect = max(bw, bh) / min(bw, bh)
    if aspect > max_aspect:
        return False, f"aspect_too_extreme:{aspect:.1f}"
    return True, ""


def _get_compactness(poly: Polygon) -> float:
    """緊湊度：polygon.area / convex_hull.area。"""
    if poly.is_empty or not poly.is_valid:
        return 0.0
    try:
        hull = poly.convex_hull
        if hull.is_empty or hull.area <= 0:
            return 1.0
        return poly.area / hull.area
    except Exception:
        return 1.0


def _get_aspect_ratio(poly: Polygon) -> float:
    """長寬比。"""
    if poly.is_empty:
        return 0.0
    bounds = poly.bounds
    bw = bounds[2] - bounds[0]
    bh = bounds[3] - bounds[1]
    if bw < 1 or bh < 1:
        return 0.0
    return max(bw, bh) / min(bw, bh)


def _compute_quality_score(
    poly: Polygon,
    image_area: float,
    img_w: int,
    img_h: int,
    main_mask_area: float | None,
) -> float:
    """
    房間候選質量評分 0–1。越高越像真實房間。
    面積、緊湊度、主體占比均為軟評分，不硬殺。
    """
    if poly.is_empty or not poly.is_valid:
        return 0.0
    score = 1.0
    ratio = poly.area / image_area if image_area > 0 else 0
    if ratio < 0.003:
        score *= 0.4
    elif ratio < 0.01:
        score *= 0.7
    elif ratio < 0.02:
        score *= 0.9
    elif 0.02 <= ratio <= 0.25:
        score *= 1.0
    elif ratio <= 0.35:
        score *= 0.8
    else:
        score *= 0.5
    thresh = get_room_edge_touch_threshold_px()
    bounds = poly.bounds
    touches = sum([
        bounds[0] <= thresh,
        bounds[2] >= img_w - thresh,
        bounds[1] <= thresh,
        bounds[3] >= img_h - thresh,
    ])
    score *= max(0.4, 1.0 - touches * 0.15)
    bw = bounds[2] - bounds[0]
    bh = bounds[3] - bounds[1]
    if bw > 0 and bh > 0:
        ar = max(bw, bh) / min(bw, bh)
        if ar > 8:
            score *= 0.5
        elif ar > 6:
            score *= 0.7
        elif ar > 4:
            score *= 0.9
    if main_mask_area and main_mask_area > 0:
        overlap_ratio = poly.area / main_mask_area
        if overlap_ratio > 0.95:
            score *= 0.5
        elif overlap_ratio > 0.9:
            score *= 0.7
        elif overlap_ratio < 0.005:
            score *= 0.8
    return round(min(1.0, max(0.0, score)), 3)


def validate_room_candidates(
    polygons: List[Polygon],
    image_size: tuple[int, int],
    main_mask: np.ndarray | None = None,
    *,
    max_area_ratio: float | None = None,
    min_area_ratio: float | None = None,
    max_valid_count: int | None = None,
    edge_threshold_px: int | None = None,
    max_edge_touches: int | None = None,
    max_aspect_ratio: float | None = None,
) -> ValidationResult:
    """
    對房間候選做最終驗證，過濾明顯非房間的區域。
    返回通過驗證的索引、被捨棄的候選及原因、質量評分。
    """
    if not polygons:
        logger.info("room_validator: validate_room_candidates empty input")
        return ValidationResult(valid_indices=[], dropped=[], scores=[])
    img_h, img_w = image_size
    logger.info("room_validator: validate_room_candidates start n=%d image=%dx%d", len(polygons), img_w, img_h)
    image_area = float(img_h * img_w)
    main_mask_area = float(np.sum(main_mask > 0)) if main_mask is not None and main_mask.size > 0 else None

    max_ar = max_area_ratio if max_area_ratio is not None else get_room_max_area_ratio()
    max_count = max_valid_count if max_valid_count is not None else get_room_max_valid_count()
    edge_px = edge_threshold_px if edge_threshold_px is not None else get_room_edge_touch_threshold_px()
    max_touches = max_edge_touches if max_edge_touches is not None else get_room_max_edge_touches()
    max_asp = max_aspect_ratio if max_aspect_ratio is not None else get_room_validator_aspect_max()
    min_valid = min(2, len(polygons))
    max_valid = min(max_count, max(6, len(polygons)))

    scored_candidates: List[tuple[int, float, float, float, float]] = []
    dropped: List[DroppedCandidate] = []

    for i, poly in enumerate(polygons):
        area_r = _get_area_ratio(poly, image_area)
        compact = _get_compactness(poly)
        aspect_r = _get_aspect_ratio(poly)
        score = _compute_quality_score(poly, image_area, img_w, img_h, main_mask_area)

        ok, reason = _boundary_touch_filter(poly, img_w, img_h, edge_px, max_touches)
        if not ok:
            dropped.append(DroppedCandidate(i, "boundary_touch", reason))
            logger.info(
                "room_validator: candidate[%d] area_ratio=%.4f compactness=%.2f aspect=%.1f score=%.3f -> dropped:%s",
                i, area_r, compact, aspect_r, score, reason,
            )
            continue
        ok, reason = _aspect_ratio_filter(poly, max_asp)
        if not ok:
            dropped.append(DroppedCandidate(i, "aspect_ratio", reason))
            logger.info(
                "room_validator: candidate[%d] area_ratio=%.4f compactness=%.2f aspect=%.1f score=%.3f -> dropped:%s",
                i, area_r, compact, aspect_r, score, reason,
            )
            continue
        if area_r > max_ar:
            dropped.append(DroppedCandidate(i, "area_ratio", f"too_high:{area_r:.3f}"))
            logger.info(
                "room_validator: candidate[%d] area_ratio=%.4f compactness=%.2f aspect=%.1f score=%.3f -> dropped:area_ratio_too_high",
                i, area_r, compact, aspect_r, score,
            )
            continue
        scored_candidates.append((i, score, area_r, compact, aspect_r))

    scored_candidates.sort(key=lambda x: x[1], reverse=True)
    n_keep = min(max_valid, len(scored_candidates))
    n_keep = max(n_keep, min(min_valid, len(scored_candidates)))
    passed_indices = [x[0] for x in scored_candidates[:n_keep]]
    scores_list = [x[1] for x in scored_candidates[:n_keep]]
    for x in scored_candidates[n_keep:]:
        dropped.append(DroppedCandidate(x[0], "exceed_max_count", f"score={x[1]:.3f}"))
        logger.info(
            "room_validator: candidate[%d] area_ratio=%.4f compactness=%.2f aspect=%.1f score=%.3f -> dropped:exceed_max_count",
            x[0], x[2], x[3], x[4], x[1],
        )

    for x in scored_candidates[:n_keep]:
        logger.info(
            "room_validator: candidate[%d] area_ratio=%.4f compactness=%.2f aspect=%.1f score=%.3f -> KEPT",
            x[0], x[2], x[3], x[4], x[1],
        )
    logger.info(
        "room_validator: validate_room_candidates done candidates=%d valid=%d dropped=%d reasons=%s",
        len(polygons),
        len(passed_indices),
        len(dropped),
        {r: sum(1 for d in dropped if d.reason == r) for r in set(d.reason for d in dropped)},
    )
    return ValidationResult(
        valid_indices=passed_indices,
        dropped=dropped,
        scores=scores_list,
    )


def validate_room_candidates_tiered(
    tiered_candidates: List[Any],
    image_size: tuple[int, int],
    main_mask: np.ndarray | None = None,
    *,
    semantic_results: list | None = None,
    max_area_ratio: float | None = None,
    max_valid_count: int | None = None,
    edge_threshold_px: int | None = None,
    max_edge_touches: int | None = None,
    max_aspect_ratio: float | None = None,
    floorplan_type: str | None = None,
) -> TieredValidationResult:
    """
    分層驗證：對 tiered 候選做驗證，輸出 high_confidence / low_confidence / dropped。
    strong_closed 通過 → 優先 high_confidence；
    large_space / small_space 通過 → 依 score 分 high / low。
    """
    result = TieredValidationResult()
    if not tiered_candidates:
        logger.info("room_validator: validate_room_candidates_tiered empty input")
        return result

    img_h, img_w = image_size
    image_area = float(img_h * img_w)
    main_mask_area = float(np.sum(main_mask > 0)) if main_mask is not None and main_mask.size > 0 else None

    max_ar = max_area_ratio if max_area_ratio is not None else get_room_max_area_ratio()
    max_count = max_valid_count if max_valid_count is not None else get_room_max_valid_count()
    edge_px = edge_threshold_px if edge_threshold_px is not None else get_room_edge_touch_threshold_px()
    max_touches = max_edge_touches if max_edge_touches is not None else get_room_max_edge_touches()
    max_asp = max_aspect_ratio if max_aspect_ratio is not None else get_room_validator_aspect_max()

    passed: List[tuple[int, Polygon, str, float, str]] = []
    dropped: List[DroppedCandidate] = []

    logger.info("room_validator: validate_room_candidates_tiered start n=%d image=%dx%d", len(tiered_candidates), img_w, img_h)
    for i, cand in enumerate(tiered_candidates):
        poly = cand.polygon
        sem = semantic_results[i] if semantic_results and i < len(semantic_results) else None
        semantic_role = getattr(sem, "semantic_size_role", None) if sem else None

        if poly is None or poly.is_empty or not poly.is_valid:
            dropped.append(DroppedCandidate(i, REASON_DROPPED_TOO_FRAGMENTED, "invalid_polygon"))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s -> dropped:%s why=invalid_polygon", i, cand.tier, semantic_role, REASON_DROPPED_TOO_FRAGMENTED)
            continue
        area_r = poly.area / image_area if image_area > 0 else 0
        compact = _get_compactness(poly)
        score = _compute_quality_score(poly, image_area, img_w, img_h, main_mask_area)

        ok, reason = _boundary_touch_filter(poly, img_w, img_h, edge_px, max_touches)
        if not ok:
            dropped.append(DroppedCandidate(i, REASON_DROPPED_BOUNDARY_TOUCH, reason))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s -> dropped:%s why=%s", i, cand.tier, semantic_role, REASON_DROPPED_BOUNDARY_TOUCH, reason)
            continue
        ok, reason = _aspect_ratio_filter(poly, max_asp)
        if not ok:
            dropped.append(DroppedCandidate(i, REASON_DROPPED_ASPECT_RATIO, reason))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s -> dropped:%s why=%s", i, cand.tier, semantic_role, REASON_DROPPED_ASPECT_RATIO, reason)
            continue
        if area_r > max_ar:
            dropped.append(DroppedCandidate(i, REASON_DROPPED_AREA_RATIO, f"too_high:{area_r:.3f}"))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s -> dropped:%s why=area_too_high", i, cand.tier, semantic_role, REASON_DROPPED_AREA_RATIO)
            continue
        dominant_thresh = 0.95 if semantic_role in ("large_room_candidate", "open_area_candidate") else 0.85
        if main_mask_area and poly.area / main_mask_area > dominant_thresh:
            dropped.append(DroppedCandidate(i, REASON_DROPPED_DOMINANT_GIANT, f"main_ratio>{dominant_thresh:.2f}"))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s -> dropped:%s why=covers_most_main", i, cand.tier, semantic_role, REASON_DROPPED_DOMINANT_GIANT)
            continue
        min_area_r = 0.001 if semantic_role == "small_room_candidate" else 0.002
        if floorplan_type == "clean_labeled_floorplan" and semantic_role == "fragment_candidate":
            min_area_r = 0.001
        if area_r < min_area_r:
            dropped.append(DroppedCandidate(i, REASON_DROPPED_TOO_SMALL, f"ratio:{area_r:.4f}<{min_area_r}"))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s -> dropped:%s why=area_too_small", i, cand.tier, semantic_role, REASON_DROPPED_TOO_SMALL)
            continue

        bounds = poly.bounds
        bw = bounds[2] - bounds[0]
        bh = bounds[3] - bounds[1]
        short_side = min(bw, bh)
        min_bw = get_min_bbox_width()
        min_bh = get_min_bbox_height()
        min_short = get_min_short_side()
        min_short_relaxed = max(4, min_short // 2) if semantic_role == "small_room_candidate" else min_short
        bbox_ok = bw >= min_bw and bh >= min_bh and short_side >= min_short_relaxed
        edge_touches = sum([
            bounds[0] <= edge_px,
            bounds[2] >= img_w - edge_px,
            bounds[1] <= edge_px,
            bounds[3] >= img_h - edge_px,
        ])
        area_px = int(poly.area)
        equipment_penalty = area_px < 8000 and edge_touches >= 2
        semantic_protect_main = semantic_role in ("medium_room_candidate", "large_room_candidate")

        if cand.tier == "strong_closed":
            reason_str = REASON_STRONG_CLOSED
        elif cand.tier == "large_space":
            reason_str = REASON_LARGE_SPACE_KEPT
        elif cand.tier == "small_space":
            reason_str = REASON_SMALL_SPACE_KEPT
        else:
            reason_str = "unknown_tier"
        passed.append((i, poly, cand.tier, score, reason_str, bbox_ok, equipment_penalty, semantic_role, semantic_protect_main))

    passed.sort(key=lambda x: x[3], reverse=True)
    n_keep = min(max_count, len(passed))
    high_conf: List[TieredRoomResult] = []
    low_conf: List[TieredRoomResult] = []

    for idx, item in enumerate(passed[:n_keep]):
        orig_i, poly, tier, score, reason_str, bbox_ok, equipment_penalty, semantic_role, semantic_protect_main = item
        would_high = tier == "strong_closed" or score >= 0.75
        force_auxiliary = equipment_penalty or (
            (not bbox_ok or tier == "small_space") and not semantic_protect_main
        )
        conf = "high_confidence" if (would_high and not force_auxiliary) else "low_confidence"
        layer = "main" if conf == "high_confidence" else "auxiliary"
        if conf == "high_confidence":
            high_conf.append(TieredRoomResult(index=orig_i, polygon=poly, tier=tier, confidence=conf, reason=reason_str, room_layer=layer))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s score=%.3f -> high_confidence layer=main", orig_i, tier, semantic_role, score)
        else:
            demote_reason = "equipment_penalty" if equipment_penalty else ("bbox_weak" if not bbox_ok else "tier_small_space")
            low_conf.append(TieredRoomResult(index=orig_i, polygon=poly, tier=tier, confidence=conf, reason=reason_str, room_layer=layer))
            logger.info("room_validator: tiered[%d] tier=%s semantic=%s score=%.3f -> low_confidence demoted=%s (bbox_ok=%s equipment_penalty=%s)", orig_i, tier, semantic_role, score, demote_reason, bbox_ok, equipment_penalty)

    for item in passed[n_keep:]:
        orig_i, _, t, score, *_ = item
        dropped.append(DroppedCandidate(orig_i, REASON_DROPPED_EXCEED_MAX_COUNT, f"score={score:.3f}"))
        logger.info("room_validator: tiered[%d] tier=%s score=%.3f -> dropped:%s why=exceed_max_count", orig_i, t, score, REASON_DROPPED_EXCEED_MAX_COUNT)

    result.high_confidence_rooms = high_conf
    result.low_confidence_rooms = low_conf
    result.dropped = dropped
    result.dropped_count_by_reason = {r: sum(1 for d in dropped if d.reason == r) for r in set(d.reason for d in dropped)}

    logger.info(
        "room_validator: validate_room_candidates_tiered high=%d low=%d dropped=%d reasons=%s",
        len(high_conf), len(low_conf), len(dropped), result.dropped_count_by_reason,
    )
    return result

