"""A+B 方案：強閉合房間優先、大/小空間分支、unresolved 二次解釋。
A+B+C：floorplan_type 驅動不同閾值；從 non-strong room_masks 直接提取 large/small。
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from typing import List

import cv2
import numpy as np
from shapely.geometry import Polygon

from app.services.floorplan_classifier import (
    FLOORPLAN_TYPE_A,
    FLOORPLAN_TYPE_B,
    FLOORPLAN_TYPE_C,
    FLOORPLAN_TYPE_D,
)

logger = logging.getLogger(__name__)

STRONG_CLOSED_TOP_N = 4
STRONG_CLOSED_MIN_COMPACTNESS = 0.42
STRONG_CLOSED_MIN_AREA_RATIO = 0.004
STRONG_CLOSED_MAX_AREA_RATIO = 0.40
STRONG_CLOSED_MAX_EDGE_TOUCHES = 2
STRONG_CLOSED_MAX_MAIN_RATIO = 0.88


def _get_tiering_thresholds(floorplan_type: str | None) -> dict:
    if floorplan_type == FLOORPLAN_TYPE_A:
        return {
            "large_min_ratio": 0.03,
            "small_max_ratio": 0.05,
            "large_min_comp": 0.18,
            "small_min_comp": 0.30,
            "min_remaining_px": 1500,
        }
    if floorplan_type == FLOORPLAN_TYPE_C:
        return {
            "large_min_ratio": 0.025,
            "small_max_ratio": 0.06,
            "large_min_comp": 0.12,
            "small_min_comp": 0.25,
            "min_remaining_px": 1200,
        }
    if floorplan_type == FLOORPLAN_TYPE_D:
        return {
            "large_min_ratio": 0.02,
            "small_max_ratio": 0.07,
            "large_min_comp": 0.10,
            "small_min_comp": 0.22,
            "min_remaining_px": 800,
        }
    return {
        "large_min_ratio": 0.03,
        "small_max_ratio": 0.05,
        "large_min_comp": 0.15,
        "small_min_comp": 0.28,
        "min_remaining_px": 1500,
    }


@dataclass
class TieredRoomCandidate:
    mask: np.ndarray
    polygon: Polygon | None = None
    tier: str = ""
    area_ratio_main: float = 0.0
    compactness: float = 0.0
    edge_touches: int = 0


@dataclass
class RoomTieringResult:
    strong_closed_rooms: List[TieredRoomCandidate] = field(default_factory=list)
    large_space_rooms: List[TieredRoomCandidate] = field(default_factory=list)
    small_space_rooms: List[TieredRoomCandidate] = field(default_factory=list)
    unresolved_or_open_area: List[np.ndarray] = field(default_factory=list)
    unresolved_polygons: List[Polygon] = field(default_factory=list)
    remaining_mask: np.ndarray | None = None


def _compute_metrics(mask: np.ndarray, main_area: int, img_h: int, img_w: int) -> dict:
    area = int(np.sum(mask > 0))
    ys, xs = np.where(mask > 0)
    if len(ys) < 2 or len(xs) < 2:
        return {"area_ratio_main": 0.0, "compactness": 0.0, "edge_touches": 4}
    x_min, x_max = int(xs.min()), int(xs.max())
    y_min, y_max = int(ys.min()), int(ys.max())
    bw = x_max - x_min + 1
    bh = y_max - y_min + 1
    bbox_area = max(1, bw * bh)
    compactness = area / bbox_area
    area_ratio_main = area / main_area if main_area > 0 else 0.0
    thresh = max(8, int(0.02 * min(img_h, img_w)))
    edge_touches = sum([
        x_min <= thresh,
        x_max >= img_w - thresh,
        y_min <= thresh,
        y_max >= img_h - thresh,
    ])
    return {"area_ratio_main": area_ratio_main, "compactness": compactness, "edge_touches": edge_touches}


def _closure_score(met: dict) -> float:
    comp = met["compactness"]
    touches = met["edge_touches"]
    ar = met["area_ratio_main"]
    touch_penalty = 1.0 - 0.15 * touches
    area_score = 1.0 if 0.01 <= ar <= 0.25 else 0.7
    return comp * max(0.3, touch_penalty) * area_score


def extract_strong_closed_rooms(
    room_masks: List[np.ndarray],
    main_mask: np.ndarray,
    image_size: tuple[int, int],
    *,
    top_n: int = STRONG_CLOSED_TOP_N,
) -> tuple[List[TieredRoomCandidate], List[np.ndarray], np.ndarray]:
    logger.info("room_tiering: extract_strong_closed_rooms start candidates=%d top_n=%d", len(room_masks) if room_masks else 0, top_n)
    if not room_masks or main_mask is None or main_mask.size == 0:
        return [], list(room_masks) if room_masks else [], main_mask.copy() if main_mask is not None else np.array([])
    img_h, img_w = image_size
    main_area = int(np.sum(main_mask > 0))
    scored: List[tuple[np.ndarray, dict, float]] = []
    for m in room_masks:
        met = _compute_metrics(m, main_area, img_h, img_w)
        ar, comp, touches = met["area_ratio_main"], met["compactness"], met["edge_touches"]
        area_px = int(np.sum(m > 0))
        if area_px < 5000 and comp > 0.92:
            continue
        if comp < STRONG_CLOSED_MIN_COMPACTNESS:
            continue
        if ar < STRONG_CLOSED_MIN_AREA_RATIO or ar > STRONG_CLOSED_MAX_AREA_RATIO:
            continue
        if touches >= STRONG_CLOSED_MAX_EDGE_TOUCHES + 1:
            continue
        if ar > STRONG_CLOSED_MAX_MAIN_RATIO:
            continue
        score = _closure_score(met)
        scored.append((m, met, score))
    scored.sort(key=lambda x: x[2], reverse=True)
    strong = []
    union_strong = np.zeros_like(main_mask, dtype=np.uint8)
    for m, met, _ in scored[:top_n]:
        union_strong = np.maximum(union_strong, (m > 0).astype(np.uint8) * 255)
        strong.append(TieredRoomCandidate(mask=m, tier="strong_closed", **{k: met[k] for k in ("area_ratio_main", "compactness", "edge_touches")}))
    strong_masks = {id(x.mask) for x in strong}
    non_strong = [m for m in room_masks if id(m) not in strong_masks]
    remaining = cv2.subtract((main_mask > 0).astype(np.uint8) * 255, union_strong)
    logger.info(
        "room_tiering: extract_strong_closed_rooms strong=%d non_strong=%d remaining_px=%d",
        len(strong), len(non_strong), int(np.sum(remaining > 0)),
    )
    return strong, non_strong, remaining


def _masks_to_polygons_simple(masks: List[np.ndarray], min_contour_area: int = 400) -> List[Polygon | None]:
    polys: List[Polygon | None] = []
    for m in masks:
        if m is None or m.size == 0:
            polys.append(None)
            continue
        m8 = (m > 0).astype(np.uint8) * 255
        contours, _ = cv2.findContours(m8, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        best = None
        best_area = 0.0
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < min_contour_area:
                continue
            approx = cv2.approxPolyDP(cnt, 5.0, closed=True)
            if len(approx) < 3:
                continue
            coords = [(float(p[0][0]), float(p[0][1])) for p in approx]
            try:
                poly = Polygon(coords)
            except Exception:
                continue
            if not poly.is_valid or poly.is_empty:
                poly = poly.buffer(0)
            if poly.is_empty or not poly.is_valid:
                continue
            if poly.area > best_area:
                best = poly
                best_area = poly.area
        polys.append(best)
    return polys


def _remaining_regions_to_masks(remaining_mask: np.ndarray, min_px: int) -> List[np.ndarray]:
    if remaining_mask is None or remaining_mask.size == 0:
        return []
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(
        (remaining_mask > 0).astype(np.uint8), connectivity=8
    )
    out = []
    for i in range(1, num_labels):
        area = stats[i, cv2.CC_STAT_AREA]
        if area >= min_px:
            out.append((labels == i).astype(np.uint8) * 255)
    logger.info("room_tiering: _remaining_regions_to_masks cc_total=%d kept=%d min_px=%d", num_labels - 1, len(out), min_px)
    return out


def _split_mask_by_neck(
    mask: np.ndarray,
    *,
    min_part_area_px: int = 2500,
) -> List[np.ndarray]:
    """Split giant weak-closed regions by morphological neck cutting."""
    if mask is None or mask.size == 0:
        return []
    m = (mask > 0).astype(np.uint8) * 255
    area = int(np.sum(m > 0))
    if area <= max(2 * min_part_area_px, 7000):
        return [m]
    eroded = cv2.erode(m, np.ones((5, 5), np.uint8), iterations=1)
    n, labels, stats, _ = cv2.connectedComponentsWithStats((eroded > 0).astype(np.uint8), connectivity=8)
    if n <= 2:
        return [m]
    parts: List[np.ndarray] = []
    for i in range(1, n):
        if int(stats[i, cv2.CC_STAT_AREA]) < 800:
            continue
        core = (labels == i).astype(np.uint8) * 255
        restored = cv2.dilate(core, np.ones((5, 5), np.uint8), iterations=1)
        restored = cv2.bitwise_and(restored, m)
        if int(np.sum(restored > 0)) >= min_part_area_px:
            parts.append(restored)
    if len(parts) < 2:
        return [m]
    logger.info("room_tiering: neck split giant region area=%d -> parts=%d", area, len(parts))
    return parts


def _classify_as_large_or_small(
    met: dict,
    th: dict,
) -> str | None:
    ar = met["area_ratio_main"]
    comp = met["compactness"]
    touches = met["edge_touches"]
    if ar >= th["large_min_ratio"]:
        if ar <= 0.55 and touches <= 3 and comp >= th["large_min_comp"]:
            return "large_space"
    if ar <= th["small_max_ratio"]:
        if ar >= 0.001 and touches <= 3 and comp >= th["small_min_comp"]:
            return "small_space"
    if th["large_min_ratio"] < ar < th["small_max_ratio"]:
        if comp >= 0.35 and touches <= 2:
            return "large_space"
        if comp >= 0.30 and touches <= 2:
            return "small_space"
    return None


def interpret_remaining_unresolved_area(
    unresolved_masks: List[np.ndarray],
) -> List[Polygon]:
    polys = _masks_to_polygons_simple(unresolved_masks, min_contour_area=300)
    return [p for p in polys if p is not None and not p.is_empty]


def run_room_tiering(
    room_masks: List[np.ndarray],
    main_mask: np.ndarray,
    image_size: tuple[int, int],
    *,
    floorplan_type: str | None = None,
) -> RoomTieringResult:
    th = _get_tiering_thresholds(floorplan_type)
    logger.info("room_tiering: run_room_tiering floorplan_type=%s thresholds=%s", floorplan_type, th)
    img_h, img_w = image_size
    main_area = int(np.sum(main_mask > 0)) if main_mask is not None else 1
    result = RoomTieringResult()

    strong_closed, non_strong_masks, remaining_mask = extract_strong_closed_rooms(
        room_masks, main_mask, image_size
    )
    result.strong_closed_rooms = strong_closed
    result.remaining_mask = remaining_mask

    large_space: List[TieredRoomCandidate] = []
    small_space: List[TieredRoomCandidate] = []
    unresolved: List[np.ndarray] = []

    def process_mask(m: np.ndarray, source: str) -> None:
        split_masks = [m]
        if floorplan_type in {FLOORPLAN_TYPE_C, FLOORPLAN_TYPE_D}:
            split_masks = _split_mask_by_neck(m)
        for sm_idx, sm in enumerate(split_masks):
            met = _compute_metrics(sm, main_area, img_h, img_w)
            ar, comp, touches = met["area_ratio_main"], met["compactness"], met["edge_touches"]
            tier = _classify_as_large_or_small(met, th)
            sub_source = f"{source}#split{sm_idx}" if len(split_masks) > 1 else source
            if tier == "large_space":
                large_space.append(TieredRoomCandidate(mask=sm, tier=tier, area_ratio_main=ar, compactness=comp, edge_touches=touches))
                logger.info("room_tiering: %s ar=%.4f comp=%.2f -> large_space", sub_source, ar, comp)
            elif tier == "small_space":
                small_space.append(TieredRoomCandidate(mask=sm, tier=tier, area_ratio_main=ar, compactness=comp, edge_touches=touches))
                logger.info("room_tiering: %s ar=%.4f comp=%.2f -> small_space", sub_source, ar, comp)
            else:
                unresolved.append(sm)
                logger.info("room_tiering: %s ar=%.4f comp=%.2f -> unresolved", sub_source, ar, comp)

    for m in non_strong_masks:
        process_mask(m, "non_strong")

    remaining_regions = _remaining_regions_to_masks(remaining_mask, th["min_remaining_px"])
    for idx, m in enumerate(remaining_regions):
        process_mask(m, f"remaining[{idx}]")

    result.large_space_rooms = large_space
    result.small_space_rooms = small_space
    result.unresolved_or_open_area = unresolved
    result.unresolved_polygons = interpret_remaining_unresolved_area(unresolved)

    polys_strong = _masks_to_polygons_simple([c.mask for c in strong_closed])
    polys_large = _masks_to_polygons_simple([c.mask for c in large_space])
    polys_small = _masks_to_polygons_simple([c.mask for c in small_space])
    for i, p in enumerate(polys_strong):
        if i < len(strong_closed) and p is not None:
            strong_closed[i].polygon = p
    for i, p in enumerate(polys_large):
        if i < len(large_space) and p is not None:
            large_space[i].polygon = p
    for i, p in enumerate(polys_small):
        if i < len(small_space) and p is not None:
            small_space[i].polygon = p

    logger.info(
        "room_tiering: run_room_tiering done strong=%d large=%d small=%d unresolved=%d unresolved_polygons=%d",
        len(strong_closed), len(large_space), len(small_space), len(unresolved), len(result.unresolved_polygons),
    )
    return result

