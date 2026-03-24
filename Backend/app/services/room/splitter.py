"""OpenCV 房間拆分 — 007 新路線核心。主體 mask → 多個房間候選 masks。
A+B+C：floorplan_type 驅動不同 splitter 參數。
"""
from __future__ import annotations

import logging
from typing import List

import cv2
import numpy as np

from app.core.config import (
    get_max_aspect_ratio,
    get_min_aspect_ratio,
    get_min_room_area_px,
)
from app.services.preprocess import preprocess_for_structure_for_splitter_by_type
from app.services.splitter_params import get_splitter_params

logger = logging.getLogger(__name__)


def _merge_main_masks(masks: List[np.ndarray]) -> np.ndarray:
    """多主體 mask 取 union。"""
    if not masks:
        return np.array([], dtype=np.uint8)
    if len(masks) == 1:
        m = masks[0]
        return (m > 0).astype(np.uint8) * 255 if m.dtype != np.uint8 else m
    out = np.zeros_like(masks[0], dtype=np.uint8)
    for m in masks:
        out = np.maximum(out, (m > 0).astype(np.uint8) * 255)
    return out


def _refine_main_mask(mask: np.ndarray) -> np.ndarray:
    """輕量精煉：填洞、平滑邊界。"""
    m = (mask > 0).astype(np.uint8) * 255
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return m


def _compute_candidate_metrics(mask: np.ndarray, main_area: int, image_area: int) -> dict:
    """計算候選的 area_ratio、compactness、bbox。"""
    area = int(np.sum(mask > 0))
    ys, xs = np.where(mask > 0)
    if len(ys) < 2 or len(xs) < 2:
        return {
            "area": area,
            "area_ratio_main": 0.0,
            "area_ratio_img": 0.0,
            "compactness": 0.0,
            "bbox": (0, 0, 0, 0),
        }
    x_min, x_max = int(xs.min()), int(xs.max())
    y_min, y_max = int(ys.min()), int(ys.max())
    bw = x_max - x_min + 1
    bh = y_max - y_min + 1
    bbox_area = max(1, bw * bh)
    compactness = area / bbox_area
    area_ratio_main = area / main_area if main_area > 0 else 0.0
    area_ratio_img = area / image_area if image_area > 0 else 0.0
    return {
        "area": area,
        "area_ratio_main": area_ratio_main,
        "area_ratio_img": area_ratio_img,
        "compactness": round(compactness, 3),
        "bbox": (x_min, y_min, x_max, y_max),
    }


def split_rooms_from_main_mask(
    main_mask: np.ndarray,
    image: np.ndarray | None = None,
    *,
    structure_image: np.ndarray | None = None,
    floorplan_type: str | None = None,
    wall_map: np.ndarray | None = None,
) -> List[np.ndarray]:
    """
    從主體 mask 拆出房間候選。
    A+B+C：floorplan_type 驅動不同 wall-preprocess、sure_fg、extra_split 參數。
    Production refactor: 若提供 wall_map，直接使用，不再呼叫 preprocess。
    """
    if main_mask is None or main_mask.size == 0:
        logger.info("room_splitter: split_rooms_from_main_mask empty main_mask, return []")
        return []
    params = get_splitter_params(floorplan_type or "text_noise_fine_lines")
    logger.info(
        "room_splitter: splitter_strategy_used=%s floorplan_type=%s chosen_params=%s",
        params.strategy_name,
        floorplan_type or "default",
        {"min_room_px": params.min_room_px, "sure_fg_def": params.sure_fg_thresh_default, "hole_close": params.hole_close_kernel_size},
    )
    m = (main_mask > 0).astype(np.uint8) * 255 if main_mask.dtype != np.uint8 else main_mask.copy()
    # 硬約束域：watershed/CC 可能產生越出 SAM 主體的標籤，輸出前一律裁回主體內
    main_body_domain = m.copy()
    h, w = m.shape[:2]
    main_area = int(np.sum(m > 0))
    image_area = h * w
    logger.info("room_splitter: split_rooms_from_main_mask start main_mask=%dx%d main_area=%d has_structure=%s wall_map=%s", h, w, main_area, structure_image is not None or image is not None, wall_map is not None)

    door_closing_applied = False
    if wall_map is not None and wall_map.size > 0:
        struct = (wall_map > 0).astype(np.uint8) * 255
        struct = cv2.bitwise_and(struct, struct, mask=m)
        m = cv2.bitwise_and(m, cv2.bitwise_not(struct))
        door_closing_applied = True
        logger.info("room_splitter: wall subtraction done (wall_map provided)")
    else:
        img = image if image is not None and image.size > 0 else structure_image
        if img is not None and img.size > 0:
            if len(img.shape) == 3:
                gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            else:
                gray = img
            struct = preprocess_for_structure_for_splitter_by_type(gray, floorplan_type=floorplan_type)
            struct = cv2.bitwise_and(struct, struct, mask=m)
            m = cv2.bitwise_and(m, cv2.bitwise_not(struct))
            door_closing_applied = True
            logger.info("room_splitter: wall subtraction done (type=%s)", floorplan_type or "default")
        else:
            m = _refine_main_mask(m)

    k_small = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (params.hole_close_kernel_size, params.hole_close_kernel_size))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k_small)
    logger.info("room_splitter: hole-closing %dx%d", params.hole_close_kernel_size, params.hole_close_kernel_size)

    fg = m
    dist = cv2.distanceTransform(fg, cv2.DIST_L2, 5)
    dist_norm = cv2.normalize(dist, None, 0, 1.0, cv2.NORM_MINMAX)

    num_cc_pre, labels_pre, stats_pre, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
    dominant_giant = False
    if num_cc_pre > 1:
        areas_pre = [stats_pre[i, cv2.CC_STAT_AREA] for i in range(1, num_cc_pre)]
        max_cc_area = max(areas_pre) if areas_pre else 0
        if main_area > 0 and max_cc_area / main_area > params.dominant_giant_ratio:
            dominant_giant = True
            logger.info("room_splitter: dominant_giant detected (max_cc=%.1f%% > %.0f%%), using lower sure_fg", 100 * max_cc_area / main_area, 100 * params.dominant_giant_ratio)

    sure_fg_thresh = params.sure_fg_thresh_dominant_giant if dominant_giant else params.sure_fg_thresh_default
    sure_fg = (dist_norm > sure_fg_thresh).astype(np.uint8) * 255
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    sure_fg = cv2.dilate(sure_fg, kernel, iterations=1)
    num_markers, markers = cv2.connectedComponents(sure_fg)
    markers = markers + 1
    unknown = cv2.subtract(fg, sure_fg)
    markers[unknown == 255] = 0

    img_bgr = np.stack([m] * 3, axis=-1) if image is None else (
        image if len(image.shape) == 3 else np.stack([image] * 3, axis=-1)
    )
    markers = cv2.watershed(img_bgr, markers.astype(np.int32))

    min_room_px = params.min_room_px
    masks_out: List[np.ndarray] = []
    for uid in range(1, num_markers + 1):
        room_mask = (markers == uid).astype(np.uint8) * 255
        if room_mask.sum() < min_room_px:
            continue
        masks_out.append(room_mask)

    if len(masks_out) < 2:
        logger.info("room_splitter: watershed yielded %d, fallback to connected_components", len(masks_out))
        num_cc, labels, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
        masks_out = []
        for i in range(1, num_cc):
            area = stats[i, cv2.CC_STAT_AREA]
            if area < min_room_px:
                continue
            room_mask = (labels == i).astype(np.uint8) * 255
            room_mask = cv2.bitwise_and(room_mask, main_body_domain)
            masks_out.append(room_mask)

    if masks_out and main_area > 0:
        areas = [int(np.sum(x > 0)) for x in masks_out]
        max_area = max(areas)
        if max_area / main_area > params.extra_split_ratio:
            dominant_giant = True
            logger.info("room_splitter: dominant_giant in output (max area_ratio=%.2f > %.2f), attempting extra split", max_area / main_area, params.extra_split_ratio)
            idx_max = int(np.argmax(areas))
            big_mask = masks_out[idx_max]
            dist2 = cv2.distanceTransform(big_mask, cv2.DIST_L2, 5)
            dist2_norm = cv2.normalize(dist2, None, 0, 1.0, cv2.NORM_MINMAX)
            sure_fg2 = (dist2_norm > params.extra_split_sure_fg).astype(np.uint8) * 255
            sure_fg2 = cv2.dilate(sure_fg2, kernel, iterations=1)
            n2, mk2 = cv2.connectedComponents(sure_fg2)
            mk2 = mk2 + 1
            unk2 = cv2.subtract(big_mask, sure_fg2)
            mk2[unk2 == 255] = 0
            img2 = np.stack([big_mask] * 3, axis=-1)
            mk2 = cv2.watershed(img2, mk2.astype(np.int32))
            sub_masks = []
            for u in range(1, n2 + 1):
                sm = (mk2 == u).astype(np.uint8) * 255
                sm = cv2.bitwise_and(sm, main_body_domain)
                if sm.sum() >= min_room_px:
                    sub_masks.append(sm)
            if len(sub_masks) >= 2:
                masks_out = [masks_out[i] for i in range(len(masks_out)) if i != idx_max] + sub_masks
                logger.info("room_splitter: extra split produced %d sub-rooms", len(sub_masks))

    # 詳細日誌：每個候選的 area_ratio、compactness、bbox
    for i, room_m in enumerate(masks_out):
        met = _compute_candidate_metrics(room_m, main_area, image_area)
        logger.info(
            "room_splitter: candidate[%d] area=%d area_ratio_main=%.4f area_ratio_img=%.4f compactness=%.2f bbox=%s",
            i, met["area"], met["area_ratio_main"], met["area_ratio_img"], met["compactness"], met["bbox"],
        )
    logger.info(
        "room_splitter: split_rooms_from_main_mask done candidates=%d door_closing=%s dominant_giant=%s",
        len(masks_out), door_closing_applied, dominant_giant,
    )
    return masks_out


def filter_room_candidates(
    masks: List[np.ndarray],
    main_mask_area: int | None = None,
    *,
    min_room_area_px: int | None = None,
    min_aspect_ratio: float | None = None,
    max_aspect_ratio: float | None = None,
    floorplan_type: str | None = None,
) -> List[np.ndarray]:
    """
    過濾房間候選：去除極小碎片與明顯非房間區域。
    clean_labeled_floorplan: 放寬 max_aspect 至 15，避免 KIT/BATH 等長形小房被 DROPPED:aspect。
    """
    if not masks:
        logger.info("room_splitter: filter_room_candidates empty input")
        return []
    min_area = min_room_area_px if min_room_area_px is not None else get_min_room_area_px()
    min_ar = min_aspect_ratio if min_aspect_ratio is not None else get_min_aspect_ratio()
    max_ar = max_aspect_ratio if max_aspect_ratio is not None else get_max_aspect_ratio()
    if floorplan_type == "clean_labeled_floorplan":
        max_ar = max(max_ar, 15.0)
        logger.info("room_splitter: filter_room_candidates clean_labeled_floorplan max_aspect relaxed to %.0f", max_ar)
    logger.info("room_splitter: filter_room_candidates start n=%d min_area=%d min_ar=%.2f max_ar=%.2f", len(masks), min_area, min_ar, max_ar)

    main_area = main_mask_area if main_mask_area is not None else sum(int(np.sum(x > 0)) for x in masks)
    img_area = masks[0].shape[0] * masks[0].shape[1] if masks else 1
    out: List[np.ndarray] = []
    for i, m in enumerate(masks):
        area = int(np.sum(m > 0))
        met = _compute_candidate_metrics(m, main_area, img_area)
        if area < min_area:
            logger.info("room_splitter: filter_room_candidates candidate[%d] area=%d area_ratio=%.4f DROPPED:area<min", i, area, met["area_ratio_main"])
            continue
        ys, xs = np.where(m > 0)
        if len(ys) < 10 or len(xs) < 10:
            logger.info("room_splitter: filter_room_candidates candidate[%d] area=%d area_ratio=%.4f DROPPED:too_small_span", i, area, met["area_ratio_main"])
            continue
        x_min, x_max = int(xs.min()), int(xs.max())
        y_min, y_max = int(ys.min()), int(ys.max())
        bw = max(1, x_max - x_min)
        bh = max(1, y_max - y_min)
        aspect = max(bw, bh) / min(bw, bh)
        if aspect < min_ar or aspect > max_ar:
            logger.info("room_splitter: filter_room_candidates candidate[%d] area=%d area_ratio=%.4f aspect=%.1f DROPPED:aspect", i, area, met["area_ratio_main"], aspect)
            continue
        small_flat_aspect_max = 15.0 if floorplan_type == "clean_labeled_floorplan" else 6.0
        if min_area <= area <= int(min_area * 1.5) and (aspect < 0.2 or aspect > small_flat_aspect_max):
            logger.info("room_splitter: filter_room_candidates candidate[%d] area=%d aspect=%.1f DROPPED:small_flat", i, area, aspect)
            continue
        bbox_area = max(1, (bw + 1) * (bh + 1))
        compactness = area / bbox_area
        if min_area <= area <= int(min_area * 1.3) and compactness > 0.85 and max(bw, bh) < 70:
            logger.info("room_splitter: filter_room_candidates candidate[%d] area=%d compactness=%.2f bbox_max=%d DROPPED:marginally_pass_symbol", i, area, compactness, max(bw, bh))
            continue
        out.append(m)
        logger.info("room_splitter: filter_room_candidates candidate[%d] area=%d area_ratio=%.4f compactness=%.2f KEPT", i, area, met["area_ratio_main"], met["compactness"])
    logger.info("room_splitter: filter_room_candidates done in=%d out=%d", len(masks), len(out))
    return out

