"""
Production / verify：將 main_body_mask 作為房間分割的硬約束域。
wall / seed / grow / candidate / polygon 均不得越出主體。
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, List

import cv2
import numpy as np
from shapely.geometry import Polygon

if TYPE_CHECKING:
    from app.services.room_seed import RoomSeed

logger = logging.getLogger(__name__)


@dataclass
class MainBodyDomain:
    """合法分割域：精煉後的二值主體與外接框。"""

    mask: np.ndarray  # uint8 0/255，與圖像同尺寸
    bbox_xyxy: tuple[float, float, float, float]
    pixels: int


@dataclass
class WallBodyConstraintStats:
    wall_pixels_full: int = 0
    wall_pixels_inside_body: int = 0
    wall_pixels_outside_body: int = 0
    wall_ratio_inside_body: float = 0.0
    main_body_pixels: int = 0


@dataclass
class MaskClipBatchStats:
    masks_count: int = 0
    masks_with_leakage: int = 0
    total_outside_body_px_before_clip: int = 0
    total_pixels_removed: int = 0


def build_main_body_domain(mask: np.ndarray, *, close_holes_kernel: int = 5) -> MainBodyDomain:
    """
    由 SAM/refine 後的主體 mask 建立分割域。
    輕量 MORPH_CLOSE 填補主體內小孔洞，不刻意向外擴張（kernel 小、僅閉合）。
    """
    if mask is None or mask.size == 0:
        z = np.zeros((1, 1), dtype=np.uint8)
        return MainBodyDomain(z, (0.0, 0.0, 0.0, 0.0), 0)
    m = (mask > 0).astype(np.uint8) * 255
    if close_holes_kernel >= 3:
        k = close_holes_kernel if close_holes_kernel % 2 == 1 else close_holes_kernel + 1
        ker = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, ker)
    ys, xs = np.where(m > 0)
    if len(xs) == 0:
        return MainBodyDomain(m, (0.0, 0.0, 0.0, 0.0), 0)
    bbox = (float(xs.min()), float(ys.min()), float(xs.max()), float(ys.max()))
    px = int(np.sum(m > 0))
    logger.info(
        "segmentation_domain: main_body_domain pixels=%d bbox=[%.0f,%.0f,%.0f,%.0f]",
        px,
        bbox[0],
        bbox[1],
        bbox[2],
        bbox[3],
    )
    return MainBodyDomain(mask=m, bbox_xyxy=bbox, pixels=px)


def constrain_wall_map_to_body(
    wall_map: np.ndarray | None,
    main_mask: np.ndarray,
) -> tuple[np.ndarray, WallBodyConstraintStats]:
    """
    effective_wall_map = wall_map ∩ main_body（清除主體外「牆」像素）。
    """
    stats = WallBodyConstraintStats()
    if main_mask is None or main_mask.size == 0:
        return np.zeros((1, 1), dtype=np.uint8), stats
    main_bin = (main_mask > 0).astype(np.uint8) * 255
    stats.main_body_pixels = int(np.sum(main_bin > 0))
    if wall_map is None or wall_map.size == 0:
        return np.zeros_like(main_bin), stats
    w = (wall_map > 0).astype(np.uint8) * 255
    if w.shape != main_bin.shape:
        logger.warning("segmentation_domain: wall_map shape mismatch, skip constrain")
        return np.zeros_like(main_bin), stats
    stats.wall_pixels_full = int(np.sum(w > 0))
    outside = cv2.bitwise_and(w, cv2.bitwise_not(main_bin))
    stats.wall_pixels_outside_body = int(np.sum(outside > 0))
    inside = cv2.bitwise_and(w, w, mask=main_bin)
    stats.wall_pixels_inside_body = int(np.sum(inside > 0))
    stats.wall_ratio_inside_body = (
        float(stats.wall_pixels_inside_body) / float(stats.main_body_pixels) if stats.main_body_pixels > 0 else 0.0
    )
    logger.info(
        "segmentation_domain: wall_constrain main_px=%d wall_full=%d wall_inside=%d wall_outside=%d wall_ratio_inside=%.4f",
        stats.main_body_pixels,
        stats.wall_pixels_full,
        stats.wall_pixels_inside_body,
        stats.wall_pixels_outside_body,
        stats.wall_ratio_inside_body,
    )
    return inside, stats


def clip_binary_mask_to_body(mask: np.ndarray | None, main_mask: np.ndarray) -> tuple[np.ndarray, int]:
    """返回 (裁切後 mask, 被移除的越界像素數)。"""
    if mask is None or mask.size == 0 or main_mask is None or main_mask.size == 0:
        return mask if mask is not None else np.array([]), 0
    if mask.shape != main_mask.shape:
        return mask, 0
    main_bin = (main_mask > 0).astype(np.uint8) * 255
    m = (mask > 0).astype(np.uint8) * 255
    before = int(np.sum(m > 0))
    out = cv2.bitwise_and(m, main_bin)
    after = int(np.sum(out > 0))
    return out, max(0, before - after)


def clip_room_masks_list(masks: List[np.ndarray], main_mask: np.ndarray) -> tuple[List[np.ndarray], MaskClipBatchStats]:
    batch = MaskClipBatchStats(masks_count=len(masks))
    out: List[np.ndarray] = []
    for m in masks:
        if m is None or m.size == 0:
            out.append(m)
            continue
        clipped, removed = clip_binary_mask_to_body(m, main_mask)
        if removed > 0:
            batch.masks_with_leakage += 1
            batch.total_outside_body_px_before_clip += removed
            batch.total_pixels_removed += removed
        out.append(clipped)
    if batch.masks_with_leakage:
        logger.info(
            "segmentation_domain: clip_room_masks leakage_masks=%d total_outside_px=%d removed=%d",
            batch.masks_with_leakage,
            batch.total_outside_body_px_before_clip,
            batch.total_pixels_removed,
        )
    return out, batch


def clip_room_seeds_to_body(seeds: List[Any], main_mask: np.ndarray, *, min_seed_px: int = 50) -> tuple[List[Any], dict]:
    """裁切每個 RoomSeed.mask 到主體內；過小則丟棄。"""
    if not seeds or main_mask is None or main_mask.size == 0:
        return seeds, {"seeds_total": len(seeds), "seeds_clipped_to_body": 0, "seeds_dropped_outside_body": 0}
    main_bin = (main_mask > 0).astype(np.uint8) * 255
    clipped_n = 0
    dropped_n = 0
    kept: List[Any] = []
    for s in seeds:
        sm = s.mask
        before = int(np.sum(sm > 0))
        new_m = cv2.bitwise_and((sm > 0).astype(np.uint8) * 255, main_bin)
        after = int(np.sum(new_m > 0))
        if before > after > 0:
            clipped_n += 1
        if after < min_seed_px:
            dropped_n += 1
            continue
        s.mask = new_m
        kept.append(s)
    meta = {
        "seeds_total": len(seeds),
        "seeds_clipped_to_body": clipped_n,
        "seeds_dropped_outside_body": dropped_n,
        "seeds_kept": len(kept),
    }
    logger.info(
        "segmentation_domain: clip_room_seeds total=%d clipped=%d dropped=%d kept=%d",
        meta["seeds_total"],
        clipped_n,
        dropped_n,
        len(kept),
    )
    return kept, meta


def clip_polygon_to_main_body_raster(
    poly: Polygon,
    main_mask: np.ndarray,
    *,
    min_area_px: float = 400.0,
) -> Polygon | None:
    """將 polygon 光柵化後與主體求交，再取最大外輪廓為新 polygon。"""
    if poly is None or poly.is_empty or not poly.is_valid or main_mask is None or main_mask.size == 0:
        return None
    h, w = main_mask.shape[:2]
    main_bin = (main_mask > 0).astype(np.uint8) * 255
    r = np.zeros((h, w), dtype=np.uint8)
    try:
        ext = np.array(poly.exterior.coords, dtype=np.int32)
        if ext.size < 3:
            return None
        cv2.fillPoly(r, [ext.reshape(-1, 1, 2)], 255)
    except Exception:
        return None
    r = cv2.bitwise_and(r, main_bin)
    _overlap_px = int(np.sum(r > 0))
    if _overlap_px < min_area_px:
        logger.warning(
            "clip_polygon_to_main_body: overlap_px=%d < min_area_px=%.0f → None (poly_area=%.0f)",
            _overlap_px, min_area_px, float(poly.area),
        )
        return None
    contours, _ = cv2.findContours(r, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    best: Polygon | None = None
    best_a = 0.0
    for cnt in contours:
        if len(cnt) < 3:
            continue
        area = float(cv2.contourArea(cnt))
        if area < min_area_px:
            continue
        approx = cv2.approxPolyDP(cnt, 3.0, closed=True)
        if len(approx) < 3:
            continue
        coords = [(float(p[0][0]), float(p[0][1])) for p in approx]
        try:
            p = Polygon(coords)
        except Exception:
            continue
        if not p.is_valid or p.is_empty:
            continue
        if p.area > best_a:
            best_a = p.area
            best = p
    return best


def clip_tiering_result_masks(tiering_result: Any, main_mask: np.ndarray) -> MaskClipBatchStats:
    """將 tiering 內所有候選 mask 裁切到主體內（fill 前後皆可呼叫）。"""
    from app.services.room.tiering import RoomTieringResult as _RTR

    if not isinstance(tiering_result, _RTR):
        return MaskClipBatchStats()
    batch = MaskClipBatchStats(masks_count=0)
    for lst in (
        tiering_result.strong_closed_rooms,
        tiering_result.large_space_rooms,
        tiering_result.small_space_rooms,
    ):
        for c in lst:
            batch.masks_count += 1
            if c.mask is None or c.mask.size == 0:
                continue
            clipped, removed = clip_binary_mask_to_body(c.mask, main_mask)
            if removed > 0:
                batch.masks_with_leakage += 1
                batch.total_outside_body_px_before_clip += removed
                batch.total_pixels_removed += removed
            c.mask = clipped
    if batch.masks_with_leakage:
        logger.info(
            "segmentation_domain: clip_tiering_masks leakage_masks=%d removed_px=%d",
            batch.masks_with_leakage,
            batch.total_pixels_removed,
        )
    return batch


def clip_polygons_list_to_body(
    polygons: List[Polygon],
    main_mask: np.ndarray,
) -> tuple[List[Polygon], dict]:
    """裁切每個房間 polygon 到主體域；無效則省略。"""
    out: List[Polygon] = []
    leaked_area = 0.0
    for _clip_i, poly in enumerate(polygons):
        if poly is None or poly.is_empty:
            logger.debug("clip_polygons_list[%d]: None/empty → dropped", _clip_i)
            continue
        clipped = clip_polygon_to_main_body_raster(poly, main_mask)
        if clipped is not None:
            if poly.area > 0 and clipped.area < poly.area * 0.999:
                leaked_area += poly.area - clipped.area
            out.append(clipped)
        else:
            # First retry: lower minimum area threshold (1 px) to catch valid large polygons
            # whose coordinates may have shifted slightly during bridge-mode operations.
            _fallback = clip_polygon_to_main_body_raster(poly, main_mask, min_area_px=1.0)
            if _fallback is not None:
                logger.warning(
                    "clip_polygons_list[%d]: clip(400px) failed but clip(1px) succeeded "
                    "area=%.0f clipped_area=%.0f → using low-threshold clip",
                    _clip_i, float(poly.area), float(_fallback.area),
                )
                if poly.area > 0 and _fallback.area < poly.area * 0.999:
                    leaked_area += poly.area - _fallback.area
                out.append(_fallback)
            else:
                _bbox = poly.bounds  # (minx, miny, maxx, maxy)
                # Last resort: if polygon has meaningful area, keep it as-is (no clip).
                # This prevents large known rooms from being silently destroyed.
                if float(poly.area) > 500.0:
                    logger.warning(
                        "clip_polygons_list[%d]: clip returned None for large poly area=%.0f "
                        "bounds=(%.0f,%.0f,%.0f,%.0f) main_mask_shape=%s → KEEPING ORIGINAL",
                        _clip_i, float(poly.area),
                        _bbox[0], _bbox[1], _bbox[2], _bbox[3],
                        str(main_mask.shape[:2]) if main_mask is not None else "None",
                    )
                    out.append(poly)
                else:
                    logger.warning(
                        "clip_polygons_list[%d]: clip returned None for poly area=%.0f "
                        "bounds=(%.0f,%.0f,%.0f,%.0f) → DROPPED",
                        _clip_i, float(poly.area),
                        _bbox[0], _bbox[1], _bbox[2], _bbox[3],
                    )
    meta = {
        "polygons_in": len(polygons),
        "polygons_out": len(out),
        "approx_area_removed_outside_body": leaked_area,
    }
    logger.info(
        "segmentation_domain: clip_polygons in=%d out=%d area_removed_outside~%.0f",
        meta["polygons_in"],
        meta["polygons_out"],
        leaked_area,
    )
    return out, meta


def evaluate_body_leakage_guard(
    *,
    valid_rooms_count: int,
    masks_clip_stats: MaskClipBatchStats | None,
    polygon_clip_meta: dict | None,
    fill_body_stops: int,
    main_area: int,
) -> tuple[bool, str | None]:
    """
    若大量候選曾越出主體、或裁切後房間過少，標記 segmentation 不可靠。
    """
    reasons: list[str] = []
    unreliable = False
    if masks_clip_stats and masks_clip_stats.masks_count > 0:
        ratio = masks_clip_stats.masks_with_leakage / max(1, masks_clip_stats.masks_count)
        if ratio > 0.5 and masks_clip_stats.total_outside_body_px_before_clip > max(500, main_area // 50):
            unreliable = True
            reasons.append(f"high_mask_leakage_ratio={ratio:.2f}")
    if polygon_clip_meta and polygon_clip_meta.get("polygons_in", 0) > 0:
        removed = float(polygon_clip_meta.get("approx_area_removed_outside_body", 0))
        if removed > max(2000.0, main_area * 0.05):
            unreliable = True
            reasons.append("large_polygon_area_clipped_outside_body")
    if valid_rooms_count < 1 and main_area > 5000:
        unreliable = True
        reasons.append("no_valid_rooms_large_main")
    if fill_body_stops > max(5000, main_area // 2):
        unreliable = True
        reasons.append("many_fill_stops_at_body_boundary")
    msg = "; ".join(reasons) if reasons else None
    if unreliable:
        logger.warning("segmentation_domain: segmentation_unreliable_due_to_body_leakage %s", msg)
    return unreliable, msg
