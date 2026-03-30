"""Convert masks to Shapely Polygons - findContours + approxPolyDP (Constitution §2)."""
from __future__ import annotations

import logging
from typing import List

import cv2

logger = logging.getLogger(__name__)
import numpy as np
from shapely.geometry import MultiPolygon, Polygon
from shapely.ops import unary_union

# Minimum area (pixels²) to keep a polygon (filter furniture/dimension/text-only matches)
MIN_POLYGON_AREA = 500  # 再降低以抓 Entrance 等極小區域

# Max polygons to keep (by area); reduces SAM over-segmentation (typical floor plan ~7 rooms)
MAX_POLYGONS = 14  # 略增以容納更多房間

# 外圍區域過濾：面積 > 圖像 35% 的 polygon 視為外圈/周邊，不計入房間
EXTERIOR_MAX_AREA_RATIO = 0.35

# Stair filter: narrow long shapes (aspect > 4) with small area relative to image
STAIR_ASPECT_RATIO = 4.0
STAIR_MAX_AREA_RATIO = 0.005  # < 0.5% of image area

# 門洞關閉：對每個 room mask 做 MORPH_CLOSE，填補門洞處的邊界斷裂
# 003: 21→11 減少過度合併，避免相鄰房間門洞一起關閉（research.md、spec FR-012）
CLOSE_DOOR_KERNEL = 11

# 合併 overlapping/相鄰 polygon：嚴格收緊，避免 Formal Living + Formal Dining、1/2 Bath + Entrance 過度合併
MERGE_INTERSECTION_RATIO = 0.35  # 需更高重疊才合併
MERGE_CENTROID_DISTANCE_PX = 70  # 收緊，只合併非常鄰近的同一房間 fragment
# 小 polygon 合併：兩者皆 < 此面積時用較寬鬆距離，合併 Pantry 等碎片
MERGE_SMALL_POLYGON_AREA = 4000
MERGE_CENTROID_SMALL_PX = 110  # 收緊小房間合併，避免誤併


def _merge_overlapping_polygons(polygons: list[Polygon]) -> list[Polygon]:
    """加強版合併：降低 ratio + 中心點距離判斷（補救 Formal Living x2、Eat-in Kitchen x2）。"""
    if len(polygons) <= 1:
        return list(polygons)
    merged = list(polygons)
    changed = True
    while changed:
        changed = False
        used: set[int] = set()
        next_list: list[Polygon] = []
        for i, pa in enumerate(merged):
            if i in used:
                continue
            current = pa
            for j in range(i + 1, len(merged)):
                if j in used:
                    continue
                pb = merged[j]
                do_merge = False
                if current.intersects(pb):
                    inter = current.intersection(pb)
                    if not inter.is_empty:
                        min_area = min(current.area, pb.area) or 1e-9
                        if inter.area / min_area >= MERGE_INTERSECTION_RATIO:
                            do_merge = True
                if not do_merge and not current.is_empty and not pb.is_empty:
                    try:
                        dist = current.centroid.distance(pb.centroid)
                        max_a, min_a = max(current.area, pb.area), min(current.area, pb.area)
                        thresh = (
                            MERGE_CENTROID_SMALL_PX
                            if max_a <= MERGE_SMALL_POLYGON_AREA and min_a <= MERGE_SMALL_POLYGON_AREA
                            else MERGE_CENTROID_DISTANCE_PX
                        )
                        # 僅當面積相近（min/max >= 0.3）時才 centroid 合併，避免小 Entrance 被併入大 1/2 Bath
                        if min_a / (max_a or 1e-9) >= 0.3 and dist < thresh:
                            do_merge = True
                    except Exception:
                        pass
                if do_merge:
                    u = unary_union([current, pb])
                    if hasattr(u, "geoms"):
                        current = max(u.geoms, key=lambda g: g.area)
                    else:
                        current = u
                    used.add(j)
                    changed = True
            if not current.is_empty and current.is_valid:
                next_list.append(current)
        merged = next_list
    return merged


def masks_to_polygons(
    masks: List[np.ndarray],
    epsilon: float = 5.0,
    *,
    min_polygon_area: int | None = None,
    max_polygons: int | None = None,
    close_door_kernel: int | None = None,
    is_small_image: bool = False,
    is_verify_mode: bool = False,
    disable_aggressive_filter: bool = False,
) -> List[Polygon]:
    """
    Convert binary masks to Shapely Polygons.
    Uses cv2.findContours + approxPolyDP(epsilon=5) per Constitution.
    Returns one Polygon per mask (largest contour).
    close_door_kernel: 對 mask 做 MORPH_CLOSE 填補門洞邊界斷裂；0 或 None 則不處理。
    """
    if masks is None:
        raise ValueError("masks is None")
    logger.info(
        "polygon: masks_to_polygons start n_masks=%d is_verify=%s disable_aggressive=%s",
        len(masks),
        is_verify_mode,
        disable_aggressive_filter,
    )
    if is_verify_mode:
        min_area = 0
        max_n = 999
    else:
        min_area = min_polygon_area if min_polygon_area is not None else (200 if is_small_image else MIN_POLYGON_AREA)
        max_n = max_polygons if max_polygons is not None else MAX_POLYGONS
    close_k = close_door_kernel if close_door_kernel is not None else CLOSE_DOOR_KERNEL
    polygons: List[Polygon] = []
    for mask in masks:
        if mask is None or mask.size == 0:
            continue
        if mask.dtype != np.uint8:
            mask = (mask > 0).astype(np.uint8) * 255
        # 關門：填補門洞處的邊界斷裂，使 polygon 邊界連續
        if close_k > 0:
            k = close_k if close_k % 2 == 1 else close_k + 1
            kernel = np.ones((k, k), np.uint8)
            mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
        contours, _ = cv2.findContours(
            mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )
        best: Polygon | None = None
        best_area = 0.0
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < min_area:
                continue
            approx = cv2.approxPolyDP(cnt, epsilon, closed=True)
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
            a = poly.area
            if a > best_area:
                best = poly
                best_area = a
        if best is not None:
            polygons.append(best)

    # Image dimensions for filters (from first mask)
    image_area = 1.0
    img_h, img_w = 0, 0
    if masks and masks[0] is not None:
        img_h, img_w = masks[0].shape[:2]
        image_area = float(img_h * img_w)

    # verify 模式：僅 contour→polygon，不 merge、不過濾 EXTERIOR/STAIR/edge
    if is_verify_mode:
        polygons.sort(key=lambda p: p.area, reverse=True)
        out = polygons[:max_n]
        logger.info("polygon: masks_to_polygons verify_mode done polygons=%d (max_n=%d)", len(out), max_n)
        return out

    # 007 主路徑：disable_aggressive_filter 時僅做 mask→polygon 幾何轉換
    # 不跑 merge、EXTERIOR/STAIR/edge 過濾、top-k 裁切。「是不是房間」由 room_validator 決定
    if disable_aggressive_filter:
        polygons.sort(key=lambda p: p.area, reverse=True)
        logger.info("polygon: masks_to_polygons disable_aggressive done polygons=%d", len(polygons))
        return polygons  # 不裁切 max_n，保留全部

    # 合併 overlapping polygon（SAM over-segmentation：Formal Living x2 → 1）
    polygons = _merge_overlapping_polygons(polygons)

    # 觸邊容差：polygon 邊界在此範圍內視為貼齊圖像邊緣（外圍常貼 3–4 邊）
    EDGE_TOLERANCE_PX = 8

    # Filter stair-like polygons: narrow long shapes with small area
    filtered: List[Polygon] = []
    for poly in polygons:
        bounds = poly.bounds
        bw = bounds[2] - bounds[0]
        bh = bounds[3] - bounds[1]
        mn = min(bw, bh) or 1e-6
        aspect = max(bw, bh) / mn
        area_ratio = poly.area / image_area
        if aspect > STAIR_ASPECT_RATIO and area_ratio < STAIR_MAX_AREA_RATIO:
            continue  # likely stair strip
        if area_ratio > EXTERIOR_MAX_AREA_RATIO:
            continue  # 面積過大，視為外圈
        # 貼齊圖像 3 邊以上且面積 > 20% → 視為外圍周邊，排除
        if img_h > 0 and img_w > 0:
            touch_left = bounds[0] <= EDGE_TOLERANCE_PX
            touch_right = bounds[2] >= img_w - EDGE_TOLERANCE_PX
            touch_top = bounds[1] <= EDGE_TOLERANCE_PX
            touch_bottom = bounds[3] >= img_h - EDGE_TOLERANCE_PX
            touches = sum([touch_left, touch_right, touch_top, touch_bottom])
            if touches >= 3 and area_ratio > 0.20:
                continue  # 外圍紫色區域，不計入房間
        filtered.append(poly)

    # Keep top N by area to reduce SAM over-segmentation
    filtered.sort(key=lambda p: p.area, reverse=True)
    out = filtered[:max_n]
    logger.info("polygon: masks_to_polygons full_filter done raw=%d filtered=%d final=%d", len(polygons), len(filtered), len(out))
    return out
