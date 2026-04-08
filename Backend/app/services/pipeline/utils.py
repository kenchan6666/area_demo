"""Shared pipeline utilities - merge, geom coords. Avoid circular imports."""
from __future__ import annotations

import logging
import re
from collections import deque
from collections import defaultdict

from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
import numpy as np

logger = logging.getLogger(__name__)

# 同名多邊形視為「同一房間過分割碎片」才合併：須有面積重疊（鄰房僅共邊則 intersection 面積為 0，不合併）
_MERGE_OVERLAP_MIN_ABS_PX2 = 25.0
_MERGE_OVERLAP_MIN_RATIO = 0.02


def _morphology_repair_polygon(
    poly: Polygon,
    image_shape: tuple[int, int],
    close_kernel: int,
) -> Polygon | None:
    """Repair local notches/spikes on a polygon using conservative mask morphology."""
    if poly is None or poly.is_empty or not poly.is_valid:
        return None
    if hasattr(poly, "geoms"):
        # MultiPolygon: repair the largest part to avoid crashing on missing exterior.
        parts = [g for g in poly.geoms if g is not None and not g.is_empty and getattr(g, "is_valid", False)]
        if not parts:
            return None
        poly = max(parts, key=lambda g: float(getattr(g, "area", 0.0)))
    if not hasattr(poly, "exterior") or poly.exterior is None:
        return None
    if close_kernel < 3:
        return None

    import cv2

    h, w = int(image_shape[0]), int(image_shape[1])
    minx, miny, maxx, maxy = poly.bounds
    x0 = max(0, int(np.floor(minx)) - close_kernel - 4)
    y0 = max(0, int(np.floor(miny)) - close_kernel - 4)
    x1 = min(w - 1, int(np.ceil(maxx)) + close_kernel + 4)
    y1 = min(h - 1, int(np.ceil(maxy)) + close_kernel + 4)
    if x1 <= x0 or y1 <= y0:
        return None

    roi_w = x1 - x0 + 1
    roi_h = y1 - y0 + 1
    local = np.zeros((roi_h, roi_w), dtype=np.uint8)
    pts = np.array(
        [[int(round(x - x0)), int(round(y - y0))] for x, y in list(poly.exterior.coords)],
        dtype=np.int32,
    )
    if pts.shape[0] < 3:
        return None
    cv2.fillPoly(local, [pts], 255)

    k_close = cv2.getStructuringElement(cv2.MORPH_RECT, (close_kernel, close_kernel))
    repaired = cv2.morphologyEx(local, cv2.MORPH_CLOSE, k_close, iterations=1)
    repaired = cv2.morphologyEx(repaired, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8), iterations=1)

    cnts, _ = cv2.findContours(repaired, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cnts:
        return None
    cnt = max(cnts, key=cv2.contourArea)
    if float(cv2.contourArea(cnt)) <= 8.0:
        return None
    approx = cv2.approxPolyDP(cnt, 1.5, closed=True)
    if len(approx) < 3:
        return None
    coords = [(float(p[0][0] + x0), float(p[0][1] + y0)) for p in approx]
    if coords[0] != coords[-1]:
        coords.append(coords[0])
    try:
        out = Polygon(coords).buffer(0)
    except Exception:
        return None
    if out.is_empty or not out.is_valid:
        return None
    if hasattr(out, "geoms"):
        parts = [g for g in out.geoms if not g.is_empty and g.is_valid]
        if not parts:
            return None
        out = max(parts, key=lambda g: float(getattr(g, "area", 0.0)))
    if out.is_empty or not out.is_valid:
        return None
    return out


def apply_polygon_postfix_for_doors(
    polygons: list[Polygon],
    image_shape: tuple[int, int],
    *,
    close_doors: bool,
    floorplan_type: str | None = None,
    door_boxes_xyxy: list[tuple[int, int, int, int]] | None = None,
    main_mask: np.ndarray | None = None,
    image_gray: np.ndarray | None = None,
    door_assignment_mode: str = "bridge",
) -> tuple[list[Polygon], dict]:
    """
    Door-closing post-fix on polygons (v1):
    - remove local spikes and small notches,
    - fill small doorway-like recesses to straighter edges.
    """
    meta = {
        "applied": False,
        "strategy": "polygon_postfix_v1",
        "total_polygons": int(len(polygons or [])),
        "changed_polygons": 0,
        "ocr_remap_applied": False,
        "door_candidates": int(len(door_boxes_xyxy or [])),
        "door_guided_patches": 0,
        "door_bridge_line_count": 0,
        "door_bridge_segments": [],
        "door_symbol_cut_polygons": 0,
        "door_area_assigned_count": 0,
        "door_area_unresolved_count": 0,
        "rejected_by_one_side_touch": 0,
        "rejected_by_outside_normal": 0,
        "door_facing_fallback_count": 0,
        "door_facing_symbol_used_count": 0,
        "door_side_pair_rule_count": 0,
        "door_connectivity_rule_count": 0,
        "door_seed_claim_rule_count": 0,
        "door_ab_rule_count": 0,
        "door_cluster_small_room_rule_count": 0,
        "door_exterior_skipped_count": 0,
        "door_bridge_hint_rule_count": 0,
        "door_closure_overlay_mask": None,
    }
    if not close_doors or not polygons:
        return polygons, meta

    fp = (floorplan_type or "").strip().lower()
    is_weak_closed = fp == "open_large_space_weak_closed"
    if is_weak_closed:
        close_kernel = 11
        ratio_min, ratio_max = 0.82, 1.35
        iou_min = 0.60
        delta_min = 4.0
    elif fp == "text_noise_fine_lines":
        close_kernel = 7
        ratio_min, ratio_max = 0.88, 1.18
        iou_min = 0.78
        delta_min = 8.0
    else:
        close_kernel = 5
        ratio_min, ratio_max = 0.90, 1.12
        iou_min = 0.82
        delta_min = 12.0

    total_poly_area = float(sum(float(p.area) for p in polygons if p is not None and not p.is_empty)) or 1.0
    repaired_list: list[Polygon] = []
    changed = 0
    door_guided_patches = 0
    door_symbol_cut_polygons = 0
    door_bridge_segments: list[tuple[int, int, int, int]] = []
    # door_i → interior side: -1 = up/left of bridge, +1 = down/right of bridge
    door_bridge_interior_sides: dict[int, int] = {}
    debug_overlay_mask = np.zeros((int(image_shape[0]), int(image_shape[1])), dtype=np.uint8)
    # Clustered doors are prone to over-extension in corridor-like regions.
    door_cluster_flags: list[bool] = [False] * len(door_boxes_xyxy or [])
    if door_boxes_xyxy:
        centers = [((x1 + x2) * 0.5, (y1 + y2) * 0.5) for x1, y1, x2, y2 in door_boxes_xyxy]
        cluster_thresh = float(max(70.0, 0.06 * max(image_shape[0], image_shape[1])))
        for i in range(len(centers)):
            for j in range(i + 1, len(centers)):
                dx = float(centers[i][0] - centers[j][0])
                dy = float(centers[i][1] - centers[j][1])
                if (dx * dx + dy * dy) ** 0.5 <= cluster_thresh:
                    door_cluster_flags[i] = True
                    door_cluster_flags[j] = True

    def _normalize_polygon(poly_in: Polygon, fallback: Polygon) -> Polygon:
        try:
            out = poly_in.buffer(0)
        except Exception:
            return fallback
        if out.is_empty or not out.is_valid:
            return fallback
        if hasattr(out, "geoms"):
            parts = [g for g in out.geoms if g is not None and not g.is_empty and getattr(g, "is_valid", False)]
            if not parts:
                return fallback
            out = max(parts, key=lambda g: float(getattr(g, "area", 0.0)))
        if out.is_empty or not out.is_valid or float(out.area) <= 1.0:
            return fallback
        return out

    def _single_polygon_part(geom: Polygon | None) -> Polygon | None:
        """Return a drawable/contourable polygon part from Polygon/MultiPolygon."""
        if geom is None or geom.is_empty or not geom.is_valid:
            return None
        if hasattr(geom, "geoms"):
            parts = [
                g
                for g in geom.geoms
                if g is not None
                and not g.is_empty
                and getattr(g, "is_valid", False)
                and hasattr(g, "exterior")
                and getattr(g, "exterior", None) is not None
            ]
            if not parts:
                return None
            return max(parts, key=lambda g: float(getattr(g, "area", 0.0)))
        if not hasattr(geom, "exterior") or getattr(geom, "exterior", None) is None:
            return None
        return geom

    def _passes_two_side_touch(poly_in: Polygon, x1: int, y1: int, x2: int, y2: int, vertical_opening: bool) -> bool:
        w_box = max(1, x2 - x1)
        h_box = max(1, y2 - y1)
        band = max(2, int(round(0.18 * min(w_box, h_box))))
        if vertical_opening:
            left = box(float(x1 - band), float(y1), float(x1 + band), float(y2))
            right = box(float(x2 - band), float(y1), float(x2 + band), float(y2))
            return poly_in.intersection(left).area > 1.0 and poly_in.intersection(right).area > 1.0
        top = box(float(x1), float(y1 - band), float(x2), float(y1 + band))
        bottom = box(float(x1), float(y2 - band), float(x2), float(y2 + band))
        return poly_in.intersection(top).area > 1.0 and poly_in.intersection(bottom).area > 1.0

    def _mask_at(xx: int, yy: int) -> int:
        if main_mask is None or main_mask.size == 0:
            return -1
        h_m, w_m = main_mask.shape[:2]
        xi = max(0, min(w_m - 1, int(xx)))
        yi = max(0, min(h_m - 1, int(yy)))
        return 1 if int(main_mask[yi, xi]) > 0 else 0

    def _passes_interior_gate(poly_in: Polygon, x1: int, y1: int, x2: int, y2: int, vertical_opening: bool) -> bool:
        cx = int(round((x1 + x2) * 0.5))
        cy = int(round((y1 + y2) * 0.5))
        step = max(3, int(round(0.2 * min(max(1, x2 - x1), max(1, y2 - y1)))))
        if vertical_opening:
            side_a = (cx, cy - step)
            side_b = (cx, cy + step)
        else:
            side_a = (cx - step, cy)
            side_b = (cx + step, cy)
        ma = _mask_at(side_a[0], side_a[1])
        mb = _mask_at(side_b[0], side_b[1])
        if ma < 0 or mb < 0 or ma == mb:
            return True
        interior = side_a if ma > mb else side_b
        if not poly_in.buffer(1.0).contains(Point(float(interior[0]), float(interior[1]))):
            return False
        outside = side_b if interior == side_a else side_a
        if poly_in.buffer(0.5).contains(Point(float(outside[0]), float(outside[1]))):
            return False
        return True

    def _pick_facing_room_idx(polys: list[Polygon], x1: int, y1: int, x2: int, y2: int, vertical_opening: bool) -> int | None:
        """
        Small fallback rule requested by user:
        choose the room on door-facing interior side and fill door core into it.
        """
        cx = int(round((x1 + x2) * 0.5))
        cy = int(round((y1 + y2) * 0.5))
        step = max(3, int(round(0.2 * min(max(1, x2 - x1), max(1, y2 - y1)))))
        if vertical_opening:
            side_a = (cx, cy - step)
            side_b = (cx, cy + step)
        else:
            side_a = (cx - step, cy)
            side_b = (cx + step, cy)
        ma = _mask_at(side_a[0], side_a[1])
        mb = _mask_at(side_b[0], side_b[1])
        interior = side_a
        if ma >= 0 and mb >= 0 and ma != mb:
            interior = side_a if ma > mb else side_b
        interior_pt = Point(float(interior[0]), float(interior[1]))
        best_idx = None
        best_score = -1.0
        for idx, p in enumerate(polys):
            if p is None or p.is_empty or not p.is_valid:
                continue
            # Prefer polygons that contain the interior sample.
            contains_bonus = 1.0 if p.buffer(1.0).contains(interior_pt) else 0.0
            near_score = 1.0 / (1.0 + float(p.distance(interior_pt)))
            score = 0.7 * contains_bonus + 0.3 * near_score
            if score > best_score:
                best_score = score
                best_idx = idx
        return best_idx if best_score >= 0.2 else None

    def _estimate_symbol_facing_side(x1: int, y1: int, x2: int, y2: int, vertical_opening: bool) -> int:
        """
        Estimate door facing side from symbol stroke density inside door bbox.
        Return -1 / +1, or 0 when uncertain.
        For vertical_opening: -1=up, +1=down.
        For horizontal_opening: -1=left, +1=right.
        """
        if image_gray is None or image_gray.size == 0:
            return 0
        import cv2

        h, w = image_gray.shape[:2]
        ex = max(1, int(round(0.15 * min(max(1, x2 - x1), max(1, y2 - y1)))))
        xx1 = max(0, x1 - ex)
        yy1 = max(0, y1 - ex)
        xx2 = min(w - 1, x2 + ex)
        yy2 = min(h - 1, y2 + ex)
        if xx2 <= xx1 or yy2 <= yy1:
            return 0
        roi = image_gray[yy1 : yy2 + 1, xx1 : xx2 + 1]
        if roi.size == 0:
            return 0
        # Dark strokes are likely wall/door symbols.
        dark = (roi < 190).astype(np.uint8)
        dark = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8), iterations=1)
        if vertical_opening:
            mid = dark.shape[0] // 2
            a = int(np.sum(dark[:mid, :]))
            b = int(np.sum(dark[mid:, :]))
        else:
            mid = dark.shape[1] // 2
            a = int(np.sum(dark[:, :mid]))
            b = int(np.sum(dark[:, mid:]))
        total = max(1, a + b)
        diff_ratio = abs(a - b) / total
        if diff_ratio < 0.12:
            return 0
        return -1 if a > b else 1

    def _find_room_idx_by_probe(polys: list[Polygon], px: int, py: int, max_dist: float) -> int | None:
        pt = Point(float(px), float(py))
        best_idx = None
        best_dist = 1e9
        for idx, p in enumerate(polys):
            if p is None or p.is_empty or not p.is_valid:
                continue
            if p.buffer(1.0).contains(pt):
                return idx
            d = float(p.distance(pt))
            if d < best_dist:
                best_dist = d
                best_idx = idx
        if best_idx is None:
            return None
        return best_idx if best_dist <= max_dist else None

    def _compactness(poly_in: Polygon) -> float:
        area = float(getattr(poly_in, "area", 0.0) or 0.0)
        per = float(getattr(poly_in, "length", 0.0) or 0.0)
        if area <= 1e-6 or per <= 1e-6:
            return 0.0
        return float((4.0 * np.pi * area) / max(1e-6, per * per))

    def _score_ab_assignment(win_poly: Polygon, door_core: Polygon) -> float:
        """
        Higher score is better:
        - reward relative gain (discourage large room swallowing)
        - penalize far protrusions from original boundary
        - penalize compactness drop
        """
        try:
            win_new = _normalize_polygon(win_poly.union(door_core), win_poly)
        except Exception:
            return -1e9
        old_area = max(1e-6, float(win_poly.area))
        new_area = max(1e-6, float(win_new.area))
        gain = max(0.0, new_area - old_area)
        rel_gain = gain / old_area
        door_area = max(1e-6, float(door_core.area))
        try:
            added = win_new.difference(win_poly)
            far_added = added.difference(win_poly.buffer(2.0))
            far_ratio = float(getattr(far_added, "area", 0.0) or 0.0) / door_area
        except Exception:
            far_ratio = 1.0
        c_old = _compactness(win_poly)
        c_new = _compactness(win_new)
        c_drop = max(0.0, c_old - c_new)
        return float(2.4 * rel_gain - 2.0 * far_ratio - 1.2 * c_drop)

    def _pick_room_by_connectivity(
        polys: list[Polygon],
        x1: int,
        y1: int,
        x2: int,
        y2: int,
        vertical_opening: bool,
    ) -> int | None:
        """
        Connectivity-first rule for door-area assignment:
        - keep bridge logic unchanged
        - decide which side of door core is more reachable within local ROI
        """
        if image_gray is None or image_gray.size == 0:
            return None
        h, w = image_gray.shape[:2]
        bw = max(1, x2 - x1)
        bh = max(1, y2 - y1)
        pad = max(8, int(round(1.4 * max(bw, bh))))
        rx1 = max(0, x1 - pad)
        ry1 = max(0, y1 - pad)
        rx2 = min(w - 1, x2 + pad)
        ry2 = min(h - 1, y2 + pad)
        if rx2 <= rx1 or ry2 <= ry1:
            return None
        roi = image_gray[ry1 : ry2 + 1, rx1 : rx2 + 1]
        if roi.size == 0:
            return None
        # Walls/text are usually dark in floorplans; treat as obstacle.
        obstacle = roi < 150
        walkable = ~obstacle
        if walkable.size == 0:
            return None

        cx = int(round((x1 + x2) * 0.5)) - rx1
        cy = int(round((y1 + y2) * 0.5)) - ry1
        step = max(3, int(round(0.28 * min(bw, bh))))
        if vertical_opening:
            sa = (cx, cy - step)
            sb = (cx, cy + step)
        else:
            sa = (cx - step, cy)
            sb = (cx + step, cy)

        def _clamp_pt(pt: tuple[int, int]) -> tuple[int, int]:
            return (
                max(0, min(walkable.shape[1] - 1, int(pt[0]))),
                max(0, min(walkable.shape[0] - 1, int(pt[1]))),
            )

        sa = _clamp_pt(sa)
        sb = _clamp_pt(sb)

        # Ensure seeds and door core are walkable in connectivity test.
        walkable[sa[1], sa[0]] = True
        walkable[sb[1], sb[0]] = True
        dx1 = max(0, min(walkable.shape[1] - 1, x1 - rx1))
        dy1 = max(0, min(walkable.shape[0] - 1, y1 - ry1))
        dx2 = max(0, min(walkable.shape[1] - 1, x2 - rx1))
        dy2 = max(0, min(walkable.shape[0] - 1, y2 - ry1))
        if dx2 <= dx1 or dy2 <= dy1:
            return None
        door_core_mask = np.zeros_like(walkable, dtype=bool)
        door_core_mask[dy1 : dy2 + 1, dx1 : dx2 + 1] = True
        walkable[door_core_mask] = True

        def _bfs_dist(seed_xy: tuple[int, int]) -> np.ndarray:
            dist = np.full(walkable.shape, -1, dtype=np.int32)
            q: deque[tuple[int, int]] = deque()
            sx, sy = seed_xy
            if not walkable[sy, sx]:
                return dist
            dist[sy, sx] = 0
            q.append((sx, sy))
            while q:
                x, y = q.popleft()
                nd = dist[y, x] + 1
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if nx < 0 or ny < 0 or ny >= walkable.shape[0] or nx >= walkable.shape[1]:
                        continue
                    if not walkable[ny, nx] or dist[ny, nx] >= 0:
                        continue
                    dist[ny, nx] = nd
                    q.append((nx, ny))
            return dist

        da = _bfs_dist(sa)
        db = _bfs_dist(sb)
        core_a = da[door_core_mask]
        core_b = db[door_core_mask]
        ra = core_a[core_a >= 0]
        rb = core_b[core_b >= 0]
        if ra.size == 0 and rb.size == 0:
            return None
        # choose side with better reachability + shorter average path
        score_a = float(ra.size) * 1.0 - (float(np.mean(ra)) if ra.size > 0 else 1e6) * 0.2
        score_b = float(rb.size) * 1.0 - (float(np.mean(rb)) if rb.size > 0 else 1e6) * 0.2
        if abs(score_a - score_b) < 1.0:
            return None
        choose_a = score_a > score_b
        pick = (sa[0] + rx1, sa[1] + ry1) if choose_a else (sb[0] + rx1, sb[1] + ry1)
        return _find_room_idx_by_probe(polys, pick[0], pick[1], max_dist=float(max(5, step * 2)))

    def _pick_room_by_seed_claim(
        polys: list[Polygon],
        x1: int,
        y1: int,
        x2: int,
        y2: int,
    ) -> int | None:
        """
        Strategy D: boundary-nearest-point BFS (A) + large-room area penalty (B).
        A: Use the room boundary point nearest to door-center as BFS seed — directly
           adjacent rooms are favoured over far-reaching large spaces.
        B: If the winner is >= 2.5x larger than runner-up and cost gap <= 30%, prefer
           the smaller room to avoid LIVING absorbing corridor doors.
        """
        if image_gray is None or image_gray.size == 0:
            return None
        import cv2

        h, w = image_gray.shape[:2]
        bw = max(1, x2 - x1)
        bh = max(1, y2 - y1)
        pad = max(10, int(round(1.8 * max(bw, bh))))
        rx1 = max(0, x1 - pad)
        ry1 = max(0, y1 - pad)
        rx2 = min(w - 1, x2 + pad)
        ry2 = min(h - 1, y2 + pad)
        if rx2 <= rx1 or ry2 <= ry1:
            return None
        roi_w = rx2 - rx1 + 1
        roi_h = ry2 - ry1 + 1

        door_core_geom = box(float(x1), float(y1), float(x2), float(y2))
        door_center = door_core_geom.centroid
        near_candidates: list[int] = []
        for idx, p in enumerate(polys):
            if p is None or p.is_empty or not p.is_valid:
                continue
            if p.intersects(door_core_geom.buffer(3.0)):
                near_candidates.append(idx)
        if not near_candidates:
            return None
        if len(near_candidates) == 1:
            return near_candidates[0]

        roi_gray = image_gray[ry1 : ry2 + 1, rx1 : rx2 + 1]
        walkable = roi_gray >= 150

        seeds: list[tuple[int, int, int]] = []  # (room_idx, sx, sy)
        room_areas: dict[int, float] = {}
        territory = np.zeros((roi_h, roi_w), dtype=np.uint8)

        for ridx in near_candidates:
            p = polys[ridx]
            if p is None or p.is_empty or not p.is_valid:
                continue
            p_draw = _single_polygon_part(p)
            if p_draw is None:
                continue
            room_areas[ridx] = float(p.area)

            poly_mask = np.zeros((roi_h, roi_w), dtype=np.uint8)
            pts = np.array(
                [[int(round(px - rx1)), int(round(py - ry1))] for px, py in list(p_draw.exterior.coords)],
                dtype=np.int32,
            )
            if pts.shape[0] < 3:
                continue
            cv2.fillPoly(poly_mask, [pts], 255)
            if int(np.sum(poly_mask > 0)) <= 0:
                continue
            territory = cv2.bitwise_or(territory, poly_mask)

            # A: boundary-nearest-point as BFS seed.
            try:
                nearest_pt = p.boundary.interpolate(p.boundary.project(door_center))
                sx = int(round(float(nearest_pt.x) - rx1))
                sy = int(round(float(nearest_pt.y) - ry1))
            except Exception:
                rp = p.representative_point()
                sx = int(round(float(rp.x) - rx1))
                sy = int(round(float(rp.y) - ry1))
            sx = max(0, min(roi_w - 1, sx))
            sy = max(0, min(roi_h - 1, sy))
            # Snap to nearest walkable pixel if seed lands on wall.
            if not walkable[sy, sx]:
                found = False
                for r in range(1, 6):
                    for ddx in range(-r, r + 1):
                        for ddy in range(-r, r + 1):
                            nx2, ny2 = sx + ddx, sy + ddy
                            if 0 <= nx2 < roi_w and 0 <= ny2 < roi_h and walkable[ny2, nx2]:
                                sx, sy = nx2, ny2
                                found = True
                                break
                        if found:
                            break
                    if found:
                        break
            seeds.append((ridx, sx, sy))

        if len(seeds) < 1:
            return None

        door_mask = np.zeros((roi_h, roi_w), dtype=np.uint8)
        dx1 = max(0, min(roi_w - 1, x1 - rx1))
        dy1 = max(0, min(roi_h - 1, y1 - ry1))
        dx2 = max(0, min(roi_w - 1, x2 - rx1))
        dy2 = max(0, min(roi_h - 1, y2 - ry1))
        if dx2 <= dx1 or dy2 <= dy1:
            return None
        door_mask[dy1 : dy2 + 1, dx1 : dx2 + 1] = 255
        allowed = ((territory > 0) | (door_mask > 0)) & walkable

        def _bfs_seed(seed_xy: tuple[int, int]) -> np.ndarray:
            dist = np.full((roi_h, roi_w), -1, dtype=np.int32)
            q: deque[tuple[int, int]] = deque()
            sx, sy = seed_xy
            if sx < 0 or sy < 0 or sx >= roi_w or sy >= roi_h:
                return dist
            if not allowed[sy, sx]:
                return dist
            dist[sy, sx] = 0
            q.append((sx, sy))
            while q:
                cx, cy = q.popleft()
                nd = dist[cy, cx] + 1
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if nx < 0 or ny < 0 or nx >= roi_w or ny >= roi_h:
                        continue
                    if not allowed[ny, nx] or dist[ny, nx] >= 0:
                        continue
                    dist[ny, nx] = nd
                    q.append((nx, ny))
            return dist

        door_pixels = door_mask > 0
        costs: list[tuple[int, float]] = []
        for ridx, sx, sy in seeds:
            dmap = _bfs_seed((sx, sy))
            vals = dmap[door_pixels]
            vals = vals[vals >= 0]
            if vals.size == 0:
                continue
            costs.append((ridx, float(np.mean(vals))))

        if not costs:
            return None
        costs.sort(key=lambda it: it[1])
        best_ridx, best_cost = costs[0]
        if len(costs) == 1:
            return best_ridx

        second_ridx, second_cost = costs[1]
        # Ambiguous: too close to decide.
        if abs(second_cost - best_cost) < 1.5:
            return None

        # B: large-room area penalty.
        # If winner is >= 2.5x bigger than runner-up and cost gap is <= 30%, prefer smaller room.
        best_area = room_areas.get(best_ridx, 1.0)
        second_area = room_areas.get(second_ridx, 1.0)
        area_ratio = best_area / max(1.0, second_area)
        cost_gap_ratio = (second_cost - best_cost) / max(1.0, abs(best_cost))
        if area_ratio >= 2.5 and cost_gap_ratio <= 0.30:
            return second_ridx

        return best_ridx

    def _assign_door_area_to_room(polys_in: list[Polygon]) -> tuple[list[Polygon], dict]:
        if not door_boxes_xyxy or not polys_in:
            return polys_in, {
                "assigned": 0,
                "unresolved": 0,
                "cut_polygons": 0,
                "reject_one_side": 0,
                "reject_outside": 0,
                "facing_fallback": 0,
                "facing_symbol_used": 0,
                "side_pair_rule": 0,
                "connectivity_rule": 0,
                "seed_claim_rule": 0,
                "ab_rule": 0,
                "cluster_small_room_rule": 0,
                "exterior_skipped": 0,
                "bridge_hint_rule": 0,
            }
        polys = list(polys_in)
        assigned = unresolved = 0
        cut_polygons = 0
        reject_one_side = 0
        reject_outside = 0
        facing_fallback = 0
        facing_symbol_used = 0
        side_pair_rule = 0
        connectivity_rule = 0
        seed_claim_rule = 0
        ab_rule = 0
        cluster_small_room_rule = 0
        exterior_skipped = 0
        bridge_hint_rule = 0

        # Door-cluster detection: if doors are spatially close, treat them as one complex cluster.
        centers = [((x1 + x2) * 0.5, (y1 + y2) * 0.5) for x1, y1, x2, y2 in door_boxes_xyxy]
        cluster_thresh = float(max(70.0, 0.06 * max(image_shape[0], image_shape[1])))
        is_clustered = [False] * len(door_boxes_xyxy)
        for i in range(len(centers)):
            for j in range(i + 1, len(centers)):
                dx = float(centers[i][0] - centers[j][0])
                dy = float(centers[i][1] - centers[j][1])
                if (dx * dx + dy * dy) ** 0.5 <= cluster_thresh:
                    is_clustered[i] = True
                    is_clustered[j] = True

        for door_i, (x1, y1, x2, y2) in enumerate(door_boxes_xyxy):
            bw = max(1, x2 - x1)
            bh = max(1, y2 - y1)
            # Clustered doors need a tighter core to avoid corridor over-capture.
            inset_ratio = 0.28 if is_clustered[door_i] else 0.18
            inset = max(1, min(6, int(round(inset_ratio * min(bw, bh)))))
            cx1 = min(x2 - 1, x1 + inset)
            cy1 = min(y2 - 1, y1 + inset)
            cx2 = max(x1 + 1, x2 - inset)
            cy2 = max(y1 + 1, y2 - inset)
            if cx2 <= cx1 or cy2 <= cy1:
                continue
            door_core = box(float(cx1), float(cy1), float(cx2), float(cy2))
            if door_core.is_empty or door_core.area <= 1.0:
                continue
            vertical_opening = bh >= bw
            cx = float((cx1 + cx2) * 0.5)
            cy = float((cy1 + cy2) * 0.5)

            # Exterior door skip: if one side is clearly outside main body, do not assign area.
            cxm = int(round(cx))
            cym = int(round(cy))
            side_step = max(3, int(round(0.28 * min(max(1, cx2 - cx1), max(1, cy2 - cy1)))))
            if vertical_opening:
                pa = (cxm, cym - side_step)
                pb = (cxm, cym + side_step)
            else:
                pa = (cxm - side_step, cym)
                pb = (cxm + side_step, cym)
            ma = _mask_at(pa[0], pa[1])
            mb = _mask_at(pb[0], pb[1])
            touched_indices = [idx for idx, p in enumerate(polys) if p is not None and not p.is_empty and p.intersects(door_core.buffer(1.0))]
            if ((ma == 0 and mb == 1) or (ma == 1 and mb == 0)) and len(touched_indices) <= 1:
                exterior_skipped += 1
                unresolved += 1
                continue

            # High-priority deterministic rule:
            # probe two sides of door normal, if both sides map to different rooms,
            # assign door core to the smaller-area side (typically interior bedroom side).
            idx_a = _find_room_idx_by_probe(polys, pa[0], pa[1], max_dist=float(max(4, side_step * 2)))
            idx_b = _find_room_idx_by_probe(polys, pb[0], pb[1], max_dist=float(max(4, side_step * 2)))
            ab_win_idx: int | None = None
            if idx_a is not None and idx_b is not None and idx_a != idx_b:
                pa_poly = polys[idx_a]
                pb_poly = polys[idx_b]
                if pa_poly is not None and pb_poly is not None and not pa_poly.is_empty and not pb_poly.is_empty:
                    score_a = _score_ab_assignment(pa_poly, door_core)
                    score_b = _score_ab_assignment(pb_poly, door_core)
                    if abs(score_a - score_b) >= 0.03:
                        ab_win_idx = idx_a if score_a > score_b else idx_b
            side_pair_win_idx: int | None = None
            if idx_a is not None and idx_b is not None and idx_a != idx_b:
                area_a = float(polys[idx_a].area) if polys[idx_a] is not None and not polys[idx_a].is_empty else 1e12
                area_b = float(polys[idx_b].area) if polys[idx_b] is not None and not polys[idx_b].is_empty else 1e12
                side_pair_win_idx = idx_a if area_a <= area_b else idx_b

            seed_claim_idx = _pick_room_by_seed_claim(polys, cx1, cy1, cx2, cy2)
            candidates: list[tuple[int, float]] = []

            # Bridge mode: determine interior side by polygon side-band occupation.
            # For each door, define two contact bands (A/B) perpendicular to the opening.
            # The candidate room with most polygon area on each band is assigned to that side.
            # Then pick the smaller of the two side-rooms (bedroom beats corridor/living).
            bridge_hint_idx: int | None = None
            bridge_loser_idx: int | None = None
            if door_assignment_mode == "bridge":
                _band_step = max(8, int(round(0.55 * min(max(1, x2 - x1), max(1, y2 - y1)))))
                if vertical_opening:
                    _band_a = box(float(cx1), float(cy1) - _band_step, float(cx2), float(cy1))
                    _band_b = box(float(cx1), float(cy2), float(cx2), float(cy2) + _band_step)
                else:
                    _band_a = box(float(cx1) - _band_step, float(cy1), float(cx1), float(cy2))
                    _band_b = box(float(cx2), float(cy1), float(cx2) + _band_step, float(cy2))
                _side_a: list[tuple[int, float]] = []  # (room_idx, overlap_area)
                _side_b: list[tuple[int, float]] = []
                for _ridx, _p in enumerate(polys):
                    if _p is None or _p.is_empty or not _p.is_valid:
                        continue
                    _oa = float(_p.intersection(_band_a).area)
                    _ob = float(_p.intersection(_band_b).area)
                    if _oa < 1.0 and _ob < 1.0:
                        continue
                    if _oa >= _ob * 1.3:
                        _side_a.append((_ridx, _oa))
                    elif _ob >= _oa * 1.3:
                        _side_b.append((_ridx, _ob))
                # Best room per side: highest overlap
                _best_a = max(_side_a, key=lambda t: t[1])[0] if _side_a else None
                _best_b = max(_side_b, key=lambda t: t[1])[0] if _side_b else None
                if _best_a is not None and _best_b is not None and _best_a != _best_b:
                    _area_a = float(polys[_best_a].area) if polys[_best_a] is not None else 1e12
                    _area_b = float(polys[_best_b].area) if polys[_best_b] is not None else 1e12
                    if _area_a <= _area_b:
                        bridge_hint_idx = _best_a
                        bridge_loser_idx = _best_b
                    else:
                        bridge_hint_idx = _best_b
                        bridge_loser_idx = _best_a
                elif _best_a is not None:
                    bridge_hint_idx = _best_a
                elif _best_b is not None:
                    bridge_hint_idx = _best_b

            # User rule: if door is in a cluster, directly assign to the smaller room.
            cluster_small_idx: int | None = None
            if is_clustered[door_i] and touched_indices:
                best_area = 1e18
                for idx in touched_indices:
                    p = polys[idx]
                    if p is None or p.is_empty:
                        continue
                    a = float(p.area)
                    if a < best_area:
                        best_area = a
                        cluster_small_idx = idx
            for idx, p in enumerate(polys):
                if p is None or p.is_empty or not p.is_valid:
                    continue
                if not p.intersects(door_core.buffer(2.0)):
                    continue
                if not _passes_two_side_touch(p, cx1, cy1, cx2, cy2, vertical_opening):
                    reject_one_side += 1
                    continue
                if not _passes_interior_gate(p, cx1, cy1, cx2, cy2, vertical_opening):
                    reject_outside += 1
                    continue
                overlap = float(p.intersection(door_core).area) / max(1e-6, float(door_core.area))
                near = 1.0 / (1.0 + float(p.distance(Point(cx, cy))))
                score = 0.65 * overlap + 0.35 * near
                candidates.append((idx, score))
            connectivity_idx = _pick_room_by_connectivity(polys, cx1, cy1, cx2, cy2, vertical_opening)

            if door_assignment_mode == "bridge" and bridge_hint_idx is not None:
                win_idx = bridge_hint_idx
                bridge_hint_rule += 1
            elif cluster_small_idx is not None:
                win_idx = cluster_small_idx
                cluster_small_room_rule += 1
            elif seed_claim_idx is not None:
                win_idx = seed_claim_idx
                seed_claim_rule += 1
            elif ab_win_idx is not None:
                win_idx = ab_win_idx
                ab_rule += 1
            elif connectivity_idx is not None:
                win_idx = connectivity_idx
                connectivity_rule += 1
            elif side_pair_win_idx is not None:
                win_idx = side_pair_win_idx
                side_pair_rule += 1
            elif candidates:
                candidates.sort(key=lambda it: it[1], reverse=True)
                win_idx, win_score = candidates[0]
                if win_score < 0.12:
                    unresolved += 1
                    continue
            elif not candidates:
                facing_side = _estimate_symbol_facing_side(cx1, cy1, cx2, cy2, vertical_opening)
                if facing_side != 0:
                    facing_symbol_used += 1
                win_idx = None
                if facing_side != 0:
                    cxm = int(round((cx1 + cx2) * 0.5))
                    cym = int(round((cy1 + cy2) * 0.5))
                    step = max(3, int(round(0.25 * min(max(1, cx2 - cx1), max(1, cy2 - cy1)))))
                    if vertical_opening:
                        target = (cxm, cym - step) if facing_side < 0 else (cxm, cym + step)
                    else:
                        target = (cxm - step, cym) if facing_side < 0 else (cxm + step, cym)
                    tpt = Point(float(target[0]), float(target[1]))
                    best_idx = None
                    best = -1.0
                    for idx, p in enumerate(polys):
                        if p is None or p.is_empty or not p.is_valid:
                            continue
                        contain = 1.0 if p.buffer(1.0).contains(tpt) else 0.0
                        near = 1.0 / (1.0 + float(p.distance(tpt)))
                        s = 0.8 * contain + 0.2 * near
                        if s > best:
                            best = s
                            best_idx = idx
                    if best_idx is not None and best >= 0.3:
                        win_idx = best_idx
                if win_idx is None:
                    win_idx = _pick_facing_room_idx(polys, cx1, cy1, cx2, cy2, vertical_opening)
                if win_idx is None:
                    unresolved += 1
                    continue
                facing_fallback += 1
            if door_assignment_mode == "bridge":
                # Bridge mode: only ADD door_core to winner; do NOT cut from other rooms.
                # Rationale: the corridor/living space adjacent to bedroom doors is legitimately
                # part of the large room's territory. Cutting it 6× would destroy LIVING DINING.
                # The bedroom gains its doorway; the large room keeps its corridor area.
                #
                # If door_core is disconnected from the winner polygon (wall-thickness gap),
                # union() produces a MultiPolygon and _normalize_polygon discards the door_core.
                # We progressively widen the door fill until it connects with the room polygon.
                _door_fill: Polygon | None = None
                _win_poly = polys[win_idx]
                for _buf in (0, 6, 12, 20):
                    _candidate = door_core.buffer(float(_buf)) if _buf > 0 else door_core
                    _unioned = _win_poly.union(_candidate)
                    if not hasattr(_unioned, "geoms"):
                        # Single polygon: connected → accept
                        _door_fill = _unioned
                        break
                if _door_fill is None:
                    # Last resort: use the full (un-inset) door bounding box to force connectivity
                    _full_box = box(float(x1), float(y1), float(x2), float(y2))
                    _door_fill = _win_poly.union(_full_box)
                polys[win_idx] = _normalize_polygon(_door_fill, polys[win_idx])
                # Cut the full door area from the loser (typically the large room, e.g. LIVING DINING).
                # This ensures the door area is rendered with the winner's (bedroom's) color, since
                # the loser (LIVING DINING) is drawn AFTER the winner and would otherwise overwrite it.
                # Only cut if bridge identified a clear loser, and only if the cut doesn't remove
                # more than 50% of the loser's area (safety guard).
                if bridge_loser_idx is not None:
                    _p_loser = polys[bridge_loser_idx]
                    if _p_loser is not None and not _p_loser.is_empty:
                        _full_door_box = box(float(x1), float(y1), float(x2), float(y2))
                        _loser_after_cut = _normalize_polygon(
                            _p_loser.difference(_full_door_box), _p_loser
                        )
                        if float(_loser_after_cut.area) > float(_p_loser.area) * 0.30:
                            polys[bridge_loser_idx] = _loser_after_cut
            else:
                # Seed/default mode: cut door_core from all touched rooms except winner.
                for idx in touched_indices:
                    if idx == win_idx:
                        continue
                    p_cut = polys[idx]
                    if p_cut is None or p_cut.is_empty:
                        continue
                    before = float(p_cut.area)
                    after_poly = _normalize_polygon(p_cut.difference(door_core), p_cut)
                    if float(after_poly.area) < before - 1e-6:
                        cut_polygons += 1
                    polys[idx] = after_poly
                polys[win_idx] = _normalize_polygon(polys[win_idx].union(door_core), polys[win_idx])
            assigned += 1
        return polys, {
            "assigned": int(assigned),
            "unresolved": int(unresolved),
            "cut_polygons": int(cut_polygons),
            "reject_one_side": int(reject_one_side),
            "reject_outside": int(reject_outside),
            "facing_fallback": int(facing_fallback),
            "facing_symbol_used": int(facing_symbol_used),
            "side_pair_rule": int(side_pair_rule),
            "connectivity_rule": int(connectivity_rule),
            "seed_claim_rule": int(seed_claim_rule),
            "ab_rule": int(ab_rule),
            "cluster_small_room_rule": int(cluster_small_room_rule),
            "exterior_skipped": int(exterior_skipped),
            "bridge_hint_rule": int(bridge_hint_rule),
        }

    def _patch_with_door_boxes(poly_in: Polygon) -> Polygon | None:
        if not door_boxes_xyxy:
            return None
        if poly_in is None or poly_in.is_empty or not poly_in.is_valid:
            return None
        import cv2

        h, w = int(image_shape[0]), int(image_shape[1])
        poly_use = _single_polygon_part(poly_in)
        if poly_use is None:
            return None
        mask = np.zeros((h, w), dtype=np.uint8)
        pts = np.array(
            [[int(round(x)), int(round(y))] for x, y in list(poly_use.exterior.coords)],
            dtype=np.int32,
        )
        if pts.shape[0] < 3:
            return None
        cv2.fillPoly(mask, [pts], 255)
        ring = cv2.morphologyEx(mask, cv2.MORPH_GRADIENT, np.ones((5, 5), np.uint8))
        patched = mask.copy()
        patched_count = 0
        for door_i, (x1, y1, x2, y2) in enumerate(door_boxes_xyxy):
            bw = max(1, x2 - x1)
            bh = max(1, y2 - y1)
            is_clustered = bool(door_cluster_flags[door_i]) if door_i < len(door_cluster_flags) else False
            # Exclude very large boxes that are likely false positives.
            if bw * bh > int(0.06 * w * h):
                continue
            # Slightly expand box, then only patch if it touches polygon boundary ring.
            ex = max(2, int(0.25 * min(bw, bh)))
            xx1 = max(0, x1 - ex)
            yy1 = max(0, y1 - ex)
            xx2 = min(w - 1, x2 + ex)
            yy2 = min(h - 1, y2 + ex)
            door_mask = np.zeros_like(mask)
            cv2.rectangle(door_mask, (xx1, yy1), (xx2, yy2), 255, thickness=-1)
            cv2.rectangle(debug_overlay_mask, (x1, y1), (x2, y2), 120, thickness=1)
            overlap = int(np.sum(cv2.bitwise_and(door_mask, ring) > 0))
            if overlap < 3:
                continue
            # Directional wall extension:
            # - door box taller -> likely vertical wall opening -> use horizontal kernel
            # - door box wider  -> likely horizontal wall opening -> use vertical kernel
            k_len = max(5, min(41, int(max(bw, bh) * 1.4)))
            if k_len % 2 == 0:
                k_len += 1
            if bh >= bw:
                k = cv2.getStructuringElement(cv2.MORPH_RECT, (k_len, 1))
            else:
                k = cv2.getStructuringElement(cv2.MORPH_RECT, (1, k_len))

            roi = patched[yy1 : yy2 + 1, xx1 : xx2 + 1]
            if roi.size == 0:
                continue
            ring_roi = ring[yy1 : yy2 + 1, xx1 : xx2 + 1]
            x1r = max(0, x1 - xx1)
            y1r = max(0, y1 - yy1)
            x2r = min(roi.shape[1] - 1, x2 - xx1)
            y2r = min(roi.shape[0] - 1, y2 - yy1)

            # Priority 1: fit and bridge a single straight wall segment across the door.
            bridge_mask = np.zeros_like(roi)
            if bh >= bw:
                # vertical door bbox -> bridge horizontally
                best = None
                ys = range(max(0, y1r - 3), min(roi.shape[0], y2r + 4))
                for yy in ys:
                    left_idx = np.where(ring_roi[yy, : max(1, x1r)] > 0)[0]
                    right_idx = np.where(ring_roi[yy, min(roi.shape[1] - 1, x2r + 1) :] > 0)[0]
                    if left_idx.size == 0 or right_idx.size == 0:
                        continue
                    xl = int(left_idx.max())
                    xr = int(min(roi.shape[1] - 1, x2r + 1 + right_idx.min()))
                    if xr <= xl:
                        continue
                    gap = xr - xl
                    if best is None or gap < best[0]:
                        best = (gap, xl, xr, yy)
                if best is not None:
                    _, xl, xr, yy = best
                    thickness = max(2, min(9, int(max(2, min(bw, bh) * 0.35))))
                    cv2.line(bridge_mask, (xl, yy), (xr, yy), 255, thickness=thickness)
                    ax1, ay1, ax2, ay2 = int(xx1 + xl), int(yy1 + yy), int(xx1 + xr), int(yy1 + yy)
                    door_bridge_segments.append((ax1, ay1, ax2, ay2))
                    cv2.line(debug_overlay_mask, (ax1, ay1), (ax2, ay2), 220, thickness=1)
                    # Record interior side: sample gray image above/below bridge line.
                    if image_gray is not None and image_gray.size > 0 and door_i not in door_bridge_interior_sides:
                        samp = max(6, int(round(0.18 * max(bw, bh))))
                        gy = yy1 + yy
                        gy_up = max(0, gy - samp)
                        gy_dn = min(int(image_gray.shape[0]) - 1, gy + samp)
                        sx1g = max(0, min(int(image_gray.shape[1]) - 1, ax1))
                        sx2g = max(0, min(int(image_gray.shape[1]) - 1, ax2))
                        if sx2g > sx1g:
                            mu = float(np.mean(image_gray[gy_up, sx1g : sx2g + 1].astype(np.float32)))
                            md = float(np.mean(image_gray[gy_dn, sx1g : sx2g + 1].astype(np.float32)))
                            # Brighter strip = room interior (not wall). -1=up, +1=down.
                            door_bridge_interior_sides[door_i] = -1 if mu > md else 1
            else:
                # horizontal door bbox -> bridge vertically
                best = None
                xs = range(max(0, x1r - 3), min(roi.shape[1], x2r + 4))
                for xx in xs:
                    top_idx = np.where(ring_roi[: max(1, y1r), xx] > 0)[0]
                    bot_idx = np.where(ring_roi[min(roi.shape[0] - 1, y2r + 1) :, xx] > 0)[0]
                    if top_idx.size == 0 or bot_idx.size == 0:
                        continue
                    yt = int(top_idx.max())
                    yb = int(min(roi.shape[0] - 1, y2r + 1 + bot_idx.min()))
                    if yb <= yt:
                        continue
                    gap = yb - yt
                    if best is None or gap < best[0]:
                        best = (gap, yt, yb, xx)
                if best is not None:
                    _, yt, yb, xx = best
                    thickness = max(2, min(9, int(max(2, min(bw, bh) * 0.35))))
                    cv2.line(bridge_mask, (xx, yt), (xx, yb), 255, thickness=thickness)
                    ax1, ay1, ax2, ay2 = int(xx1 + xx), int(yy1 + yt), int(xx1 + xx), int(yy1 + yb)
                    door_bridge_segments.append((ax1, ay1, ax2, ay2))
                    cv2.line(debug_overlay_mask, (ax1, ay1), (ax2, ay2), 220, thickness=1)
                    # Record interior side: sample gray image left/right of bridge line.
                    if image_gray is not None and image_gray.size > 0 and door_i not in door_bridge_interior_sides:
                        samp = max(6, int(round(0.18 * max(bw, bh))))
                        gx = xx1 + xx
                        gx_lt = max(0, gx - samp)
                        gx_rt = min(int(image_gray.shape[1]) - 1, gx + samp)
                        sy1g = max(0, min(int(image_gray.shape[0]) - 1, ay1))
                        sy2g = max(0, min(int(image_gray.shape[0]) - 1, ay2))
                        if sy2g > sy1g:
                            ml = float(np.mean(image_gray[sy1g : sy2g + 1, gx_lt].astype(np.float32)))
                            mr = float(np.mean(image_gray[sy1g : sy2g + 1, gx_rt].astype(np.float32)))
                            # -1=left, +1=right.
                            door_bridge_interior_sides[door_i] = -1 if ml > mr else 1

            added = cv2.bitwise_and(bridge_mask, cv2.bitwise_not(roi))
            if int(np.sum(added > 0)) <= 0:
                # Priority 2 (fallback): directional close in local ROI.
                # Disable for clustered doors to avoid long corridor-like protrusions.
                if is_clustered:
                    continue
                closed = cv2.morphologyEx(roi, cv2.MORPH_CLOSE, k, iterations=1)
                added = cv2.bitwise_and(closed, cv2.bitwise_not(roi))
                if int(np.sum(added > 0)) <= 0:
                    continue

            # If bridge line exists, only allow growth near the bridge band.
            if int(np.sum(bridge_mask > 0)) > 0:
                if bh >= bw:
                    band_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (11, 3))
                else:
                    band_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 11))
                bridge_band = cv2.dilate(bridge_mask, band_kernel, iterations=1)
                added = cv2.bitwise_and(added, bridge_band)
                if int(np.sum(added > 0)) <= 0:
                    continue

            # Keep extension conservative around detected door area.
            local_door = np.zeros_like(roi)
            cv2.rectangle(
                local_door,
                (x1r, y1r),
                (x2r, y2r),
                255,
                thickness=-1,
            )
            # Shrink dilation window so added areas stay close to door opening.
            local_door = cv2.dilate(local_door, np.ones((3, 3), np.uint8), iterations=1)
            added = cv2.bitwise_and(added, local_door)
            if int(np.sum(added > 0)) <= 0:
                continue
            roi_out = cv2.bitwise_or(roi, added)
            patched[yy1 : yy2 + 1, xx1 : xx2 + 1] = roi_out
            np.maximum(
                debug_overlay_mask[yy1 : yy2 + 1, xx1 : xx2 + 1],
                added,
                out=debug_overlay_mask[yy1 : yy2 + 1, xx1 : xx2 + 1],
            )
            patched_count += 1
        if patched_count == 0:
            return None
        patched = cv2.morphologyEx(patched, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8), iterations=1)
        cnts, _ = cv2.findContours(patched, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not cnts:
            return None
        cnt = max(cnts, key=cv2.contourArea)
        if float(cv2.contourArea(cnt)) <= 8.0:
            return None
        approx = cv2.approxPolyDP(cnt, 1.5, closed=True)
        if len(approx) < 3:
            return None
        coords = [(float(p[0][0]), float(p[0][1])) for p in approx]
        if coords[0] != coords[-1]:
            coords.append(coords[0])
        try:
            out = Polygon(coords).buffer(0)
        except Exception:
            return None
        if out.is_empty or not out.is_valid:
            return None
        nonlocal door_guided_patches
        door_guided_patches += patched_count
        return out

    # In bridge mode, keep a copy of original polygons so large rooms can be restored
    # if the repair/patching step accidentally collapses them.
    original_polygons = list(polygons) if door_assignment_mode == "bridge" else None

    for poly_i, poly in enumerate(polygons):
        if poly is None or poly.is_empty or not poly.is_valid:
            logger.debug("postfix_poly[%d]: None/empty/invalid → skip", poly_i)
            repaired_list.append(poly)
            continue
        local_kernel = close_kernel
        if is_weak_closed:
            area_ratio = float(poly.area) / total_poly_area
            if area_ratio >= 0.22:
                # Large living-like regions need stronger notch filling.
                local_kernel = max(local_kernel, 13)
        repaired = _morphology_repair_polygon(poly, image_shape, close_kernel=local_kernel)
        door_guided = _patch_with_door_boxes(repaired if repaired is not None else poly)
        if door_guided is not None:
            repaired = door_guided
        final_poly = poly
        if repaired is not None:
            old_area = float(poly.area)
            new_area = float(repaired.area)
            if old_area > 1.0 and new_area > 1.0:
                ratio = new_area / old_area
                if ratio_min <= ratio <= ratio_max:
                    try:
                        inter = float(poly.intersection(repaired).area)
                        union = float(poly.union(repaired).area)
                    except Exception:
                        inter, union = 0.0, 0.0
                    iou = (inter / union) if union > 1e-6 else 0.0
                    delta = abs(new_area - old_area)
                    if iou >= iou_min and delta >= delta_min:
                        final_poly = repaired
                    else:
                        logger.debug(
                            "postfix_poly[%d]: repair REJECTED old=%.0f new=%.0f ratio=%.3f iou=%.3f delta=%.0f",
                            poly_i, old_area, new_area, ratio, iou, delta,
                        )
                else:
                    logger.debug(
                        "postfix_poly[%d]: repair RATIO_OUT old=%.0f new=%.0f ratio=%.3f (min=%.2f max=%.2f)",
                        poly_i, old_area, new_area, ratio, ratio_min, ratio_max,
                    )
        logger.debug(
            "postfix_poly[%d]: before=%.0f after_repair=%.0f accepted=%s",
            poly_i,
            float(poly.area),
            float(final_poly.area) if final_poly is not None and not final_poly.is_empty else 0.0,
            str(final_poly is not poly),
        )

        if final_poly is not poly:
            changed += 1
        repaired_list.append(final_poly)

    # Log areas before door assignment
    if door_assignment_mode == "bridge":
        for _di, _dp in enumerate(repaired_list):
            _da = float(_dp.area) if (_dp is not None and not _dp.is_empty) else 0.0
            logger.debug("postfix_pre_assign[%d]: area=%.0f", _di, _da)

    repaired_list, assign_meta = _assign_door_area_to_room(repaired_list)

    # Log areas after door assignment
    if door_assignment_mode == "bridge":
        for _di, _dp in enumerate(repaired_list):
            _da = float(_dp.area) if (_dp is not None and not _dp.is_empty) else 0.0
            logger.debug("postfix_post_assign[%d]: area=%.0f", _di, _da)

    # Bridge mode safety: restore any polygon that lost >50% area vs original.
    # This prevents large rooms (LIVING DINING) from being silently destroyed by
    # patching side-effects, which would cause them to be filtered downstream.
    if original_polygons is not None:
        for _i, (_orig, _rep) in enumerate(zip(original_polygons, repaired_list)):
            if _orig is None or _orig.is_empty:
                continue
            _orig_area = float(_orig.area)
            if _orig_area < 1.0:
                continue
            _rep_area = float(_rep.area) if (_rep is not None and not _rep.is_empty) else 0.0
            if _rep_area < _orig_area * 0.50:
                logger.warning(
                    "postfix_bridge_restore[%d]: orig=%.0f rep=%.0f ratio=%.3f → restoring original",
                    _i, _orig_area, _rep_area, _rep_area / max(1.0, _orig_area),
                )
                repaired_list[_i] = _orig
            else:
                logger.info(
                    "postfix_bridge_safeguard[%d]: orig=%.0f rep=%.0f ratio=%.3f → OK (no restore needed)",
                    _i, _orig_area, _rep_area, _rep_area / max(1.0, _orig_area),
                )
    door_symbol_cut_polygons += int(assign_meta["cut_polygons"])

    meta["applied"] = bool(changed > 0)
    meta["changed_polygons"] = int(changed)
    meta["door_guided_patches"] = int(door_guided_patches)
    meta["door_bridge_line_count"] = int(len(door_bridge_segments))
    meta["door_bridge_segments"] = [list(seg) for seg in door_bridge_segments]
    meta["door_symbol_cut_polygons"] = int(door_symbol_cut_polygons)
    meta["door_area_assigned_count"] = int(assign_meta["assigned"])
    meta["door_area_unresolved_count"] = int(assign_meta["unresolved"])
    meta["rejected_by_one_side_touch"] = int(assign_meta["reject_one_side"])
    meta["rejected_by_outside_normal"] = int(assign_meta["reject_outside"])
    meta["door_facing_fallback_count"] = int(assign_meta["facing_fallback"])
    meta["door_facing_symbol_used_count"] = int(assign_meta["facing_symbol_used"])
    meta["door_side_pair_rule_count"] = int(assign_meta["side_pair_rule"])
    meta["door_connectivity_rule_count"] = int(assign_meta["connectivity_rule"])
    meta["door_seed_claim_rule_count"] = int(assign_meta["seed_claim_rule"])
    meta["door_ab_rule_count"] = int(assign_meta["ab_rule"])
    meta["door_cluster_small_room_rule_count"] = int(assign_meta["cluster_small_room_rule"])
    meta["door_exterior_skipped_count"] = int(assign_meta["exterior_skipped"])
    meta["door_bridge_hint_rule_count"] = int(assign_meta["bridge_hint_rule"])
    if int(np.sum(debug_overlay_mask > 0)) > 0:
        meta["door_closure_overlay_mask"] = debug_overlay_mask
    return repaired_list, meta


def format_numbered_room_name(base: str, index: int) -> str:
    """
    同類型多間房命名：中文緊貼數字（睡房1）；英文加空格（Bedroom 1）。
    index 為 1-based。
    """
    b = (base or "").strip()
    if not b or re.match(r"^Room\s+\d+$", b, re.I):
        return f"Room {index}"
    last = b[-1]
    if "\u4e00" <= last <= "\u9fff":
        return f"{b}{index}"
    return f"{b} {index}"


def _pair_should_merge_overlap_fragments(a: Polygon, b: Polygon) -> bool:
    """兩個同名候選是否應視為同一房間的碎片（可 union）。"""
    try:
        inter = a.intersection(b)
    except Exception:
        return False
    if inter.is_empty or inter.area <= 0:
        return False
    ma = min(a.area, b.area)
    if ma <= 0:
        return False
    return inter.area >= _MERGE_OVERLAP_MIN_RATIO * ma or inter.area >= _MERGE_OVERLAP_MIN_ABS_PX2


def _cluster_polygon_indices(polys: list[Polygon]) -> list[list[int]]:
    """Union-find：有面積重疊的 polygon 劃為同一簇（僅共邊不重疊則不同簇）。"""
    n = len(polys)
    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a: int, b: int) -> None:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    for i in range(n):
        for j in range(i + 1, n):
            if _pair_should_merge_overlap_fragments(polys[i], polys[j]):
                union(i, j)
    buckets: dict[int, list[int]] = defaultdict(list)
    for i in range(n):
        buckets[find(i)].append(i)
    return list(buckets.values())


def merge_same_name_polygons(
    polygons: list[Polygon], room_names: list[str]
) -> tuple[list, list[str], list[int] | None]:
    """
    同名房間處理：
    - 若多個 polygon 有**面積重疊**（over-segmentation 碎片），合併為一間，名稱不變。
    - 若同名但**互不重疊**（如兩間睡房），保留多間並命名 睡房1、睡房2（或 Bedroom 1、2）。
    Room N 不合併（每個獨立 key）。
    返回 (merged_polys, merged_names, first_indices)。
    first_indices[i] = 該輸出項對應的原始 polygon 索引（簇內取最小），供 semantic 映射使用。
    """
    logger.info("pipeline_utils: merge_same_name_polygons start n=%d", len(polygons))
    groups: dict[str, list[tuple[Polygon, str, int]]] = defaultdict(list)
    for i, (poly, name) in enumerate(zip(polygons, room_names)):
        if poly.is_empty or not poly.is_valid:
            continue
        n = (name or "").strip()
        if re.match(r"^Room\s+\d+$", n, re.I):
            key = f"__room_{i}"
        else:
            key = (n or "").lower() or f"__unnamed_{i}"
        groups[key].append((poly, name, i))

    merged_polys: list = []
    merged_names: list[str] = []
    first_indices: list[int] = []
    # 依每組最早出現的原始索引排序，輸出順序穩定
    sorted_group_items = sorted(
        groups.items(),
        key=lambda kv: min(t[2] for t in kv[1]),
    )
    for _key, items in sorted_group_items:
        polys = [p for p, _, _ in items]
        orig_name = (items[0][1] or "").strip() or f"Room {len(merged_polys) + 1}"
        if len(polys) == 1:
            merged_polys.append(polys[0])
            merged_names.append(orig_name)
            first_indices.append(items[0][2])
            continue

        clusters = _cluster_polygon_indices(polys)
        # 大房先編號 1（與視覺上「主臥」習慣較一致）
        def _cluster_area(loc_idxs: list[int]) -> float:
            u = unary_union([polys[k] for k in loc_idxs])
            return float(u.area) if not u.is_empty else 0.0

        clusters_sorted = sorted(clusters, key=_cluster_area, reverse=True)
        multi = len(clusters_sorted) > 1
        if multi:
            logger.info(
                "pipeline_utils: duplicate name split into %d rooms base=%r → numbered",
                len(clusters_sorted),
                orig_name,
            )
        for ci, loc_idxs in enumerate(clusters_sorted):
            chunk = [polys[k] for k in loc_idxs]
            union = unary_union(chunk)
            if union.is_empty:
                continue
            first_idx = min(items[k][2] for k in loc_idxs)
            if multi:
                disp = format_numbered_room_name(orig_name, ci + 1)
            else:
                disp = orig_name
            merged_polys.append(union)
            merged_names.append(disp)
            first_indices.append(first_idx)
    logger.info("pipeline_utils: merge_same_name_polygons done in=%d out=%d", len(polygons), len(merged_polys))
    return merged_polys, merged_names, first_indices


def _norm_room_label(name: str | None) -> str:
    s = (name or "").strip().upper()
    s = re.sub(r"\s+", " ", s)
    return s


def enforce_unique_room_labels(
    polygons: list[Polygon],
    room_names: list[str],
    unique_labels: set[str] | None = None,
) -> list[str]:
    """
    Ensure selected labels appear at most once globally.

    For each target label, keep the largest-area polygon's name and demote
    remaining duplicates to Room N. This is used to suppress OCR split artifacts
    such as multiple "BED RM" / "LIVING & DINING" labels.
    """
    if not polygons or not room_names:
        return room_names
    targets = {_norm_room_label(x) for x in (unique_labels or {"BED RM", "LIVING & DINING"})}

    def _base_key_for_unique(name: str | None) -> str:
        """Normalize numbered variants: 'BED RM 2' / '廚房2' -> base label."""
        k = _norm_room_label(name)
        if not k:
            return k
        # Support both spaced and non-spaced numeric suffixes:
        # - "BED RM 2" -> "BED RM"
        # - "廚房2" -> "廚房"
        m = re.match(r"^(.*?)(?:\s*\d+)$", k)
        if m:
            base = _norm_room_label(m.group(1))
            if base in targets:
                return base
        return k

    out = list(room_names)
    buckets: dict[str, list[int]] = defaultdict(list)
    for i, n in enumerate(room_names):
        k = _base_key_for_unique(n)
        if k in targets:
            buckets[k].append(i)
    for label, idxs in buckets.items():
        if len(idxs) <= 1:
            continue
        keep_idx = max(
            idxs,
            key=lambda i: float(polygons[i].area) if i < len(polygons) and polygons[i] is not None else 0.0,
        )
        for i in idxs:
            if i == keep_idx:
                # Keep base label for readability: BED RM / LIVING & DINING
                out[i] = label
                continue
            out[i] = f"Room {i + 1}"
        logger.info(
            "pipeline_utils: enforce_unique_room_labels label=%r keep=%d demoted=%s",
            label,
            keep_idx,
            [i for i in idxs if i != keep_idx],
        )
    return out


def _is_room_n(name: str | None) -> bool:
    return bool(re.match(r"^Room\s+\d+$", (name or "").strip(), re.I))


def post_merge_semantic_absorb(
    polygons: list[Polygon],
    room_names: list[str],
    first_indices: list[int] | None = None,
    protected_room_n_indices_living: set[int] | None = None,
    protected_room_n_indices_master: set[int] | None = None,
    floorplan_type: str | None = None,
    hard_boundary_mode: bool = False,
) -> tuple[list[Polygon], list[str], list[int] | None]:
    """
    Post-process semantic merges to reduce persistent split artifacts:
    1) absorb small unnamed Room N touching LIVING & DINING into that anchor;
    2) if MASTER BEDROOM is abnormally small, absorb one adjacent BED/BED RM fragment.
    """
    if not polygons or not room_names or len(polygons) != len(room_names):
        return polygons, room_names, first_indices
    if first_indices is None:
        first_indices = list(range(len(polygons)))
    polys = list(polygons)
    names = list(room_names)
    first = list(first_indices)
    alive = [True] * len(polys)
    protected_living = protected_room_n_indices_living or set()
    protected_master = protected_room_n_indices_master or set()

    def _norm(i: int) -> str:
        return _norm_room_label(names[i])

    def _area(i: int) -> float:
        try:
            return float(polys[i].area)
        except Exception:
            return 0.0

    total_area = sum(max(0.0, _area(i)) for i in range(len(polys))) or 1.0

    fp = (floorplan_type or "").strip().lower()

    # 1) absorb small unnamed neighbors into LIVING & DINING
    # Guardrails:
    # - in weak-closed open plans, only absorb tiny scraps;
    # - never absorb fragments close to BED / MASTER anchors.
    living_idxs = [i for i in range(len(polys)) if alive[i] and _norm(i) == "LIVING & DINING"]
    bed_like_idxs = [
        i
        for i in range(len(polys))
        if alive[i] and _norm(i) in {"BED RM", "BEDROOM", "MASTER BED RM", "MASTER BEDROOM"}
    ]
    if living_idxs:
        living_anchor = max(living_idxs, key=_area)
        living_ratio = _area(living_anchor) / total_area
        for i in range(len(polys)):
            if not alive[i] or i == living_anchor:
                continue
            if i in protected_living:
                continue
            if not _is_room_n(names[i]):
                continue
            ratio = _area(i) / total_area
            # Open weak-closed plans are sensitive; only allow tiny scraps.
            max_ratio = 0.12
            if fp == "open_large_space_weak_closed":
                max_ratio = 0.02
            if hard_boundary_mode:
                max_ratio = min(max_ratio, 0.015)
            if ratio > max_ratio:
                continue
            try:
                gap = polys[living_anchor].distance(polys[i])
            except Exception:
                continue
            # If LIVING&DINING is already dominant, avoid further absorption in weak-open plans.
            if fp == "open_large_space_weak_closed" and living_ratio >= 0.45:
                continue
            if hard_boundary_mode and living_ratio >= 0.40:
                continue
            # Do not absorb if candidate is close to BED / MASTER anchors.
            close_to_bed = False
            for b in bed_like_idxs:
                if b == i:
                    continue
                try:
                    if polys[b].distance(polys[i]) <= 5.0:
                        close_to_bed = True
                        break
                except Exception:
                    continue
            if close_to_bed:
                continue
            max_gap = 2.5 if not hard_boundary_mode else 1.2
            if gap <= max_gap:
                polys[living_anchor] = unary_union([polys[living_anchor], polys[i]])
                first[living_anchor] = min(first[living_anchor], first[i])
                alive[i] = False
                logger.info(
                    "pipeline_utils: post_merge absorb into LIVING&DINING anchor=%d from=%d ratio=%.4f gap=%.2f",
                    living_anchor,
                    i,
                    ratio,
                    gap,
                )

    # 2) master-priority absorb:
    #   - always allow adjacent tiny Room N fragments;
    #   - allow adjacent BED RM fragment only when it is extremely close/connected
    #     AND clearly small vs master (to avoid swallowing valid secondary bedrooms).
    master_idxs = [
        i for i in range(len(polys))
        if alive[i] and _norm(i) in {"MASTER BEDROOM", "MASTER BED RM"}
    ]
    if master_idxs:
        m = max(master_idxs, key=_area)
        # Continue absorbing while there are obvious split fragments around master.
        # This avoids "master split into two/three tiny parts" persisting after one merge.
        for _ in range(3):
            m_area = max(1.0, _area(m))
            m_ratio = _area(m) / total_area
            if m_ratio > 0.10:
                break
            cand = []
            for i in range(len(polys)):
                if not alive[i] or i == m:
                    continue
                if i in protected_master:
                    continue
                nm = _norm(i)
                is_room_n = _is_room_n(names[i])
                is_bed_rm_like = nm in {"BED RM", "BED", "BEDROOM"}
                if not is_room_n and not is_bed_rm_like:
                    continue
                ratio = _area(i) / total_area
                if ratio > 0.12:
                    continue
                try:
                    gap = polys[m].distance(polys[i])
                except Exception:
                    continue
                allow = False
                if is_room_n:
                    allow = gap <= (1.5 if hard_boundary_mode else 2.5)
                else:
                    # BED RM only when it looks like a split fragment near master:
                    # - extremely close/connected;
                    # - small globally (not an independent bedroom);
                    # - not larger than master.
                    allow = (
                        (not hard_boundary_mode)
                        and gap <= 1.5
                        and ratio <= 0.05
                        and _area(i) <= 0.8 * m_area
                    )
                if allow:
                    cand.append((gap, -_area(i), i, "room_n" if is_room_n else "bedrm_like"))
            if not cand:
                break
            cand.sort()
            _, _, c, ctype = cand[0]
            polys[m] = unary_union([polys[m], polys[c]])
            first[m] = min(first[m], first[c])
            alive[c] = False
            logger.info(
                "pipeline_utils: post_merge expand MASTER anchor=%d from=%d type=%s master_ratio=%.4f",
                m,
                c,
                ctype,
                m_ratio,
            )

    out_polys: list[Polygon] = []
    out_names: list[str] = []
    out_first: list[int] = []
    for i in range(len(polys)):
        if not alive[i]:
            continue
        out_polys.append(polys[i])
        out_names.append(names[i])
        out_first.append(first[i])
    return out_polys, out_names, out_first


def prune_artifact_room_candidates(
    polygons: list[Polygon],
    room_names: list[str],
    first_indices: list[int] | None = None,
    semantic_roles: list[str | None] | None = None,
    main_mask: np.ndarray | None = None,
) -> tuple[list[Polygon], list[str], list[int] | None]:
    """
    Remove obvious non-room artifacts from final candidates (edge slivers / wall strips).

    Rules (conservative):
    - only unnamed fallback rooms (Room N) are eligible;
    - fragment_candidate and very small area -> drop;
    - small/fragment rooms mostly lying on main-mask boundary band -> drop.
    """
    if not polygons or not room_names or len(polygons) != len(room_names):
        return polygons, room_names, first_indices
    if first_indices is None:
        first_indices = list(range(len(polygons)))
    roles = semantic_roles or [None] * len(polygons)
    h = w = 0
    boundary_band = None
    main_area = 0.0
    main_bbox_xyxy: tuple[int, int, int, int] | None = None
    if main_mask is not None and getattr(main_mask, "size", 0) > 0:
        import cv2

        mb = (main_mask > 0).astype(np.uint8) * 255
        h, w = mb.shape[:2]
        main_area = float(np.sum(mb > 0)) or 1.0
        ys, xs = np.where(mb > 0)
        if ys.size > 0 and xs.size > 0:
            main_bbox_xyxy = (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
        eroded = cv2.erode(mb, np.ones((9, 9), np.uint8), iterations=1)
        boundary_band = cv2.bitwise_and(mb, cv2.bitwise_not(eroded))
    out_polys: list[Polygon] = []
    out_names: list[str] = []
    out_first: list[int] = []
    for i, (poly, name) in enumerate(zip(polygons, room_names)):
        n = (name or "").strip()
        role = roles[i] if i < len(roles) else None
        area_ratio = (float(poly.area) / float(main_area)) if main_area > 0 else 0.0
        drop = False
        if _is_room_n(n):
            if role == "fragment_candidate" and area_ratio <= 0.02:
                drop = True
            elif role in {"small_room_candidate", "fragment_candidate"} and area_ratio <= 0.03 and boundary_band is not None:
                import cv2

                pm = np.zeros((h, w), dtype=np.uint8)
                try:
                    pts = np.array(
                        [[int(x), int(y)] for x, y in list(poly.exterior.coords)],
                        dtype=np.int32,
                    )
                except Exception:
                    pts = np.zeros((0, 2), dtype=np.int32)
                if pts.shape[0] >= 3:
                    cv2.fillPoly(pm, [pts], 255)
                    poly_px = int(np.sum(pm > 0))
                    if poly_px > 0:
                        edge_px = int(np.sum(cv2.bitwise_and(pm, boundary_band) > 0))
                        edge_ratio = float(edge_px) / float(poly_px)
                        minx, miny, maxx, maxy = poly.bounds
                        bw = max(1e-6, float(maxx - minx))
                        bh = max(1e-6, float(maxy - miny))
                        elongation = max(bw, bh) / max(1.0, min(bw, bh))
                        # Hard edge strip: mostly on boundary.
                        if edge_ratio >= 0.75:
                            drop = True
                        # Soft edge strip: elongated thin ribbon attached to boundary.
                        elif edge_ratio >= 0.50 and elongation >= 3.5:
                            drop = True
                        # Side-car strip: small elongated Room-N attached to outer shell.
                        elif (
                            area_ratio <= 0.03
                            and edge_ratio >= 0.20
                            and elongation >= 2.4
                            and main_bbox_xyxy is not None
                        ):
                            mbx0, mby0, mbx1, mby1 = main_bbox_xyxy
                            dist_to_shell = min(
                                abs(float(minx) - float(mbx0)),
                                abs(float(maxx) - float(mbx1)),
                                abs(float(miny) - float(mby0)),
                                abs(float(maxy) - float(mby1)),
                            )
                            if dist_to_shell <= 10.0:
                                drop = True
        if drop:
            logger.info(
                "pipeline_utils: prune_artifact_room_candidates drop idx=%d name=%r role=%r area_ratio=%.4f",
                i,
                n,
                role,
                area_ratio,
            )
            continue
        out_polys.append(poly)
        out_names.append(name)
        out_first.append(first_indices[i] if i < len(first_indices) else i)
    return out_polys, out_names, out_first


def geom_to_draw_parts(geom):
    """Yield Polygon parts from Polygon or MultiPolygon for drawing."""
    if hasattr(geom, "geoms"):
        for g in geom.geoms:
            yield g
    elif hasattr(geom, "exterior") and geom.exterior:
        yield geom


def geom_to_coords_for_room(geom) -> list[list[float]] | None:
    """Get coords for RoomSchema.polygon; supports Polygon and MultiPolygon."""
    parts = list(geom_to_draw_parts(geom))
    if not parts:
        return None
    best = max(parts, key=lambda p: p.area if hasattr(p, "area") else 0)
    if best.is_empty or not getattr(best, "exterior", None) or not best.exterior:
        return None
    return [[float(c[0]), float(c[1])] for c in best.exterior.coords]


# ─────────────────────────────────────────────────────────────────────────────
# Phase 6 – T044: simplify_polygon_to_vector (FR-002, FR-004)
# ─────────────────────────────────────────────────────────────────────────────

_SIMPLIFY_TOLERANCE_DEFAULT = 5.0   # pixels — base tolerance (overridden by adaptive calc below)
_SIMPLIFY_TOLERANCE_COARSE = 10.0   # fallback for very large polygons (>50k px²)
_SIMPLIFY_MIN_VERTICES = 4          # minimum meaningful polygon after simplification

# Convex-hull substitution threshold:
# If poly.area / convex_hull.area >= this ratio, the polygon is "nearly rectangular/convex"
# (e.g. a rectangle with a small door-bump protrusion) → replace with convex hull.
#
# Calibration:
#   Door-fill bump (KIT):        ratio ≈ 0.96+ → triggers ✓
#   Step/L-shape boundary:       ratio ≈ 0.80–0.92 → does NOT trigger ✓
#   Tiny notch (<5% area):       ratio ≈ 0.95+ → triggers (acceptable, artifact)
# Setting to 0.95 prevents legitimate room boundary concavities from being filled.
_CONVEX_RATIO_THRESHOLD = 0.95

# Collinear merging: remove intermediate vertex if turn angle is below this (degrees)
_COLLINEAR_ANGLE_DEG = 12.0


def _minimum_rotated_rectangle_ortho(
    poly: "Polygon",
    min_ratio: float = 0.92,
    max_area_err: float = 0.15,
) -> "Polygon | None":
    """
    If the polygon is close to rectangular (area / MRR.area >= min_ratio),
    return an axis-aligned version of its minimum rotated rectangle.

    Returns None if:
    - The polygon is not close enough to rectangular (e.g. L-shape, T-shape)
    - The axis-aligned result differs by more than max_area_err from original

    This cleanly handles "slightly-rotated rectangles" that confuse per-edge snapping.
    """
    import math as _math
    try:
        mrr = poly.minimum_rotated_rectangle
        if mrr is None or mrr.is_empty or float(mrr.area) <= 0:
            return None
        ratio = float(poly.area) / float(mrr.area)
        if ratio < min_ratio:
            return None

        # Get the MRR corner points and compute its principal axis angle
        coords = list(mrr.exterior.coords[:-1])
        if len(coords) < 3:
            return None

        # Find the longest edge of MRR to determine orientation
        edges = []
        for i in range(len(coords)):
            x0, y0 = coords[i]
            x1, y1 = coords[(i + 1) % len(coords)]
            dx, dy = x1 - x0, y1 - y0
            length = _math.sqrt(dx * dx + dy * dy)
            edges.append((length, dx, dy))
        longest = max(edges, key=lambda e: e[0])
        angle_rad = _math.atan2(longest[2], longest[1])
        angle_deg = _math.degrees(angle_rad)

        # Snap the angle to nearest 0/90
        snapped = round(angle_deg / 90.0) * 90.0
        # Rotate MRR so longest edge aligns with axis
        from shapely.affinity import rotate as _rotate
        aligned = _rotate(mrr, -angle_deg, origin=mrr.centroid, use_radians=False)

        # Get axis-aligned bounding box of the rotated MRR
        from shapely.geometry import box as _box
        b = aligned.bounds  # (minx, miny, maxx, maxy)
        rect = _box(b[0], b[1], b[2], b[3])

        # Rotate back
        result = _rotate(rect, angle_deg, origin=mrr.centroid, use_radians=False)

        # For near-axis-aligned rectangles, just use the AABB directly
        # (simpler and avoids floating-point round-trips)
        if abs(angle_deg % 90) <= 5.0 or abs((angle_deg % 90) - 90) <= 5.0:
            result = rect  # already axis-aligned

        if result is None or result.is_empty or not result.is_valid:
            return None

        # Validate area error
        area_err = abs(float(result.area) - float(poly.area)) / float(poly.area)
        if area_err > max_area_err:
            return None

        return result.buffer(0)
    except Exception:
        return None


def _pca_rotate_snap_restore(
    poly: "Polygon",
    angle_snap_deg: float = 25.0,
    max_area_change: float = 0.22,
) -> "Polygon":
    """
    PCA-guided orthogonalization for non-rectangular polygons:
    1. Compute principal axis angle via SVD of centered coordinates
    2. Rotate polygon to axis-aligned orientation
    3. Apply per-edge orthogonal snapping (_orthogonalize_rectilinear)
    4. Rotate back to original orientation

    Falls back to the original polygon if any step fails or area change is too large.
    """
    import math as _math
    try:
        coords_arr = np.array(poly.exterior.coords[:-1], dtype=float)
        if len(coords_arr) < 4:
            return poly

        centered = coords_arr - coords_arr.mean(axis=0)
        _, _, Vt = np.linalg.svd(centered, full_matrices=False)
        # Principal axis angle (angle of first right singular vector)
        angle_rad = float(np.arctan2(Vt[0, 1], Vt[0, 0]))
        angle_deg = _math.degrees(angle_rad)

        # Only rotate if the tilt is meaningful (> 1°) and not too large (< 45°)
        tilt = abs(angle_deg % 90)
        if tilt > 45:
            tilt = 90 - tilt
        if tilt < 1.0:
            # Already nearly axis-aligned; skip PCA rotation, use direct snap
            return _orthogonalize_rectilinear(poly, angle_snap_deg, max_area_change=max_area_change)

        from shapely.affinity import rotate as _rotate
        centroid = poly.centroid
        rotated = _rotate(poly, -angle_deg, origin=centroid, use_radians=False)

        # Apply per-edge orthogonal snap
        snapped = _orthogonalize_rectilinear(rotated, angle_snap_deg, max_area_change=max_area_change)
        if snapped is None or snapped.is_empty:
            return _orthogonalize_rectilinear(poly, angle_snap_deg, max_area_change=max_area_change)

        # Rotate back
        result = _rotate(snapped, angle_deg, origin=centroid, use_radians=False)
        if result is None or result.is_empty or not result.is_valid:
            return _orthogonalize_rectilinear(poly, angle_snap_deg, max_area_change=max_area_change)

        # Validate area change
        if float(poly.area) > 0:
            area_change = abs(float(result.area) - float(poly.area)) / float(poly.area)
            if area_change > max_area_change:
                return _orthogonalize_rectilinear(poly, angle_snap_deg, max_area_change=max_area_change)

        return result.buffer(0)
    except Exception:
        return poly


def _orthogonalize_rectilinear(
    poly: "Polygon",
    angle_snap_deg: float = 25.0,
    min_edge_px: float = 2.0,
    max_area_change: float = 0.22,
) -> "Polygon":
    """
    Snap polygon edges to the nearest horizontal/vertical direction, then
    rebuild vertices from intersections of adjacent snapped edge lines.

    This converts "slightly tilted walls" and staircase morphological artifacts
    into clean right-angle outlines, matching the visual appearance users expect
    from a rectilinear floor plan.

    Preserves legitimate room shapes (L-shape, step shape) — only edge ANGLES
    are snapped, not positions.  If the reconstructed polygon differs in area
    by more than max_area_change, the original polygon is returned unchanged.
    """
    import math as _math

    coords = list(poly.exterior.coords[:-1])
    n = len(coords)
    if n < 4:
        return poly

    pts = np.array(coords, dtype=float)

    # ── 1. Compute per-edge direction, snap to 0/90/180/270 ────────────────
    dirs: list[float | None] = []
    for i in range(n):
        dx = float(pts[(i + 1) % n][0] - pts[i][0])
        dy = float(pts[(i + 1) % n][1] - pts[i][1])
        length = _math.sqrt(dx * dx + dy * dy)
        if length < min_edge_px:
            dirs.append(None)
            continue
        angle = _math.degrees(_math.atan2(dy, dx))
        snapped = round(angle / 90.0) * 90.0
        diff = abs(angle - snapped)
        if diff > 180:
            diff = 360.0 - diff
        dirs.append(snapped if diff <= angle_snap_deg else angle)

    # ── 2. Remove degenerate edges, keep (start_point, direction) pairs ────
    valid: list[tuple[np.ndarray, float]] = [
        (pts[i], dirs[i]) for i in range(n) if dirs[i] is not None
    ]
    if len(valid) < 4:
        return poly

    # ── 3. Merge consecutive edges with same direction ─────────────────────
    merged: list[tuple[np.ndarray, float]] = []
    m = len(valid)
    i = 0
    while i < m:
        pt_i, dir_i = valid[i]
        j = i + 1
        while j < m:
            _, dir_j = valid[j % m]
            diff = abs(dir_j - dir_i) % 360
            if diff > 180:
                diff = 360 - diff
            if diff < 5.0:
                j += 1
            else:
                break
        merged.append((pt_i, dir_i))
        i = j

    if len(merged) < 3:
        return poly

    # ── 4. Rebuild vertices from intersections of adjacent snapped lines ───
    new_pts: list[np.ndarray] = []
    m2 = len(merged)
    for i in range(m2):
        p0, d0 = merged[i]
        p1, d1 = merged[(i + 1) % m2]
        r0, r1 = _math.radians(d0), _math.radians(d1)
        v0 = np.array([_math.cos(r0), _math.sin(r0)])
        v1 = np.array([_math.cos(r1), _math.sin(r1)])
        # Solve: p0 + t*v0 = p1 + s*v1
        A = np.array([[v0[0], -v1[0]], [v0[1], -v1[1]]])
        b = np.array([p1[0] - p0[0], p1[1] - p0[1]])
        det = float(A[0, 0] * A[1, 1] - A[0, 1] * A[1, 0])
        if abs(det) < 1e-6:
            new_pts.append((p0 + p1) * 0.5)
        else:
            t = float((b[0] * A[1, 1] - b[1] * A[0, 1]) / det)
            new_pts.append(p0 + t * v0)

    if len(new_pts) < 3:
        return poly

    try:
        from shapely.geometry import Polygon as _SP
        candidate = _SP(new_pts).buffer(0)
        if candidate.is_empty or not candidate.is_valid:
            return poly
        # Reject if area changed too much (degenerate intersection)
        if poly.area > 0 and abs(float(candidate.area) - float(poly.area)) / float(poly.area) > max_area_change:
            return poly
        return candidate
    except Exception:
        return poly


def _merge_collinear_vertices(coords: list, angle_tol_deg: float = _COLLINEAR_ANGLE_DEG) -> list:
    """
    Remove vertices where consecutive edges are nearly collinear.
    This cleans up staircase artifacts from morphological operations.
    Returns a new closed coordinate list (last == first).
    """
    pts = [c for c in coords[:-1]]  # strip repeated endpoint
    n = len(pts)
    if n < 4:
        return coords
    pts_arr = np.array(pts, dtype=float)
    keep = []
    for i in range(n):
        prev = pts_arr[(i - 1) % n]
        curr = pts_arr[i]
        nxt = pts_arr[(i + 1) % n]
        v1 = curr - prev
        v2 = nxt - curr
        len1 = float(np.linalg.norm(v1))
        len2 = float(np.linalg.norm(v2))
        if len1 < 0.5 or len2 < 0.5:
            keep.append(pts[i])
            continue
        cos_a = float(np.dot(v1, v2) / (len1 * len2))
        cos_a = max(-1.0, min(1.0, cos_a))
        turn_deg = float(np.degrees(np.arccos(abs(cos_a))))
        if turn_deg > angle_tol_deg:
            keep.append(pts[i])
    if len(keep) < 3:
        return coords
    keep.append(keep[0])
    return keep


def simplify_polygon_to_vector(
    geom,
    *,
    tolerance: float | None = None,
    preserve_topology: bool = True,
) -> dict | None:
    """
    Simplify a Shapely Polygon/MultiPolygon to a compact [[x,y],...] coordinate list.

    Strategy (in order):
    1. Douglas-Peucker simplification (removes sub-pixel noise).
    2. Collinear vertex merging (removes staircase door-bump artifacts).
    3. Near-convex substitution: if area/convex_hull_area > threshold (polygon is
       nearly rectangular/convex after door-closing), replace with convex_hull for
       a clean geometric shape (e.g. rectangle instead of rectangle-with-door-bump).

    NOTE: This only affects the *visual vector boundary* (vector_region).
    Area calculations and OCR remap use the original post-fix polygon.

    Returns a dict matching VectorRegionSchema, or None on failure.
    """
    if geom is None or (hasattr(geom, "is_empty") and geom.is_empty):
        return None

    # Resolve MultiPolygon to largest part
    if hasattr(geom, "geoms"):
        parts = [g for g in geom.geoms if g is not None and not g.is_empty and g.is_valid]
        if not parts:
            return None
        geom = max(parts, key=lambda g: float(getattr(g, "area", 0.0)))

    if not hasattr(geom, "exterior") or geom.exterior is None:
        return None
    if geom.is_empty or not geom.is_valid:
        try:
            geom = geom.buffer(0)
        except Exception:
            return None
        if geom.is_empty or not geom.is_valid:
            return None

    # Auto-select tolerance: adaptive based on polygon bounding-box diagonal.
    # ~3% of diagonal removes morphological staircases (typically 5–20px) while
    # preserving real room features (door widths ~40px+, corridors ~50px+).
    import math as _math_tol
    if tolerance is None:
        bounds = geom.bounds
        diagonal = _math_tol.sqrt(
            (bounds[2] - bounds[0]) ** 2 + (bounds[3] - bounds[1]) ** 2
        )
        tolerance = max(5.0, diagonal * 0.030)

    def _dp_safe(poly, tol):
        try:
            s = poly.simplify(tol, preserve_topology=preserve_topology)
        except Exception:
            return poly
        if hasattr(s, "geoms"):
            parts = [g for g in s.geoms if not g.is_empty and g.is_valid]
            s = max(parts, key=lambda g: float(g.area)) if parts else poly
        return s if (hasattr(s, "exterior") and s.exterior and not s.is_empty) else poly

    # Step 1: first D-P pass — removes large-scale noise
    simplified = _dp_safe(geom, tolerance)

    # Step 1.5: minimum rotated rectangle substitution (new in 010-vector-edit-ortho)
    # For near-rectangular polygons (area/MRR >= 0.92), use axis-aligned MRR directly.
    # This cleanly handles slightly-rotated rectangles that cause area-change overflows
    # in per-edge snapping (e.g. a rectangle rotated 5° that exceeds max_area_change=0.22).
    try:
        _mrr_result = _minimum_rotated_rectangle_ortho(simplified)
        if _mrr_result is not None and not _mrr_result.is_empty and _mrr_result.is_valid:
            raw_coords_mrr = list(_mrr_result.exterior.coords[:-1])
            if len(raw_coords_mrr) >= _SIMPLIFY_MIN_VERTICES:
                coords = [[round(float(x), 2), round(float(y), 2)] for x, y in raw_coords_mrr]
                if coords[0] != coords[-1]:
                    coords.append(coords[0])
                return {
                    "type": "polygon",
                    "coordinates": coords,
                    "simplification_tolerance": float(tolerance),
                }
    except Exception:
        pass

    # Step 2: PCA-guided orthogonal snapping
    # For non-rectangular polygons, first rotate to principal axis alignment,
    # apply per-edge snapping, then rotate back. Falls back to direct per-edge
    # snap if PCA rotation is small or fails.
    try:
        ortho = _pca_rotate_snap_restore(simplified)
        if (ortho is not None
                and not ortho.is_empty
                and ortho.is_valid
                and hasattr(ortho, "exterior")
                and ortho.exterior is not None
                and len(list(ortho.exterior.coords)) >= _SIMPLIFY_MIN_VERTICES + 1):
            simplified = ortho
    except Exception:
        pass

    # Step 3: second D-P pass AFTER orthogonalization — removes small staircase steps
    # that remain after snapping. A step of height H will be removed if H < tolerance.
    simplified = _dp_safe(simplified, tolerance)

    # Step 4: collinear vertex merging — cleans up any remaining near-collinear vertices
    raw_coords = list(simplified.exterior.coords)
    raw_coords = _merge_collinear_vertices(raw_coords, _COLLINEAR_ANGLE_DEG)

    if len(raw_coords) < _SIMPLIFY_MIN_VERTICES + 1:
        raw_coords = list(geom.exterior.coords)
        if len(raw_coords) < _SIMPLIFY_MIN_VERTICES + 1:
            return None
        tolerance = 0.0

    # Rebuild polygon from cleaned coords to check convexity
    try:
        from shapely.geometry import Polygon as _Poly
        cleaned_poly = _Poly(raw_coords).buffer(0)
    except Exception:
        cleaned_poly = simplified

    # Step 4: near-convex substitution
    # If the polygon is nearly convex (area ≥ 95% of convex hull), use convex hull.
    # This turns "rectangle-with-door-bump" → clean rectangle.
    try:
        if (cleaned_poly is not None
                and not cleaned_poly.is_empty
                and cleaned_poly.is_valid
                and hasattr(cleaned_poly, "convex_hull")):
            hull = cleaned_poly.convex_hull
            if (hull is not None
                    and not hull.is_empty
                    and float(hull.area) > 0
                    and float(cleaned_poly.area) / float(hull.area) >= _CONVEX_RATIO_THRESHOLD):
                # Use convex hull as the vector representation
                hull_coords = list(hull.exterior.coords)
                hull_coords = _merge_collinear_vertices(hull_coords, _COLLINEAR_ANGLE_DEG)
                if len(hull_coords) >= _SIMPLIFY_MIN_VERTICES + 1:
                    raw_coords = hull_coords
                    tolerance = -1.0  # sentinel: convex hull was used
    except Exception:
        pass

    # Ensure closed ring (last == first)
    coords = [[round(float(x), 2), round(float(y), 2)] for x, y in raw_coords]
    if coords[0] != coords[-1]:
        coords.append(coords[0])

    return {
        "type": "polygon",
        "coordinates": coords,
        "simplification_tolerance": round(tolerance, 2),
    }


# ─────────────────────────────────────────────────────────────────────────────
# Phase 7+8 – T047/T048: compute_wall_segments (FR-005, FR-P12)
# Computes per-room wall segment lengths and identifies shared walls.
# ─────────────────────────────────────────────────────────────────────────────

_WALL_SHARED_TOLERANCE = 3.0   # pixels: two segment endpoints are "shared" if within this distance
_PIXEL_TO_UNIT_FALLBACK = 1.0  # identity if calibration scale not provided


def _segment_hash(x0: float, y0: float, x1: float, y1: float) -> str:
    """Stable unique hash for an undirected segment (sorted endpoints)."""
    import hashlib
    a = (round(x0, 1), round(y0, 1))
    b = (round(x1, 1), round(y1, 1))
    lo, hi = (a, b) if a <= b else (b, a)
    raw = f"{lo[0]},{lo[1]}-{hi[0]},{hi[1]}"
    return hashlib.md5(raw.encode()).hexdigest()[:12]


def _extract_segments(poly: Polygon) -> list[tuple[float, float, float, float]]:
    """Return list of (x0,y0,x1,y1) edge segments from a Polygon's exterior."""
    if poly is None or poly.is_empty or not hasattr(poly, "exterior"):
        return []
    coords = list(poly.exterior.coords)
    segs = []
    for i in range(len(coords) - 1):
        x0, y0 = coords[i]
        x1, y1 = coords[i + 1]
        segs.append((float(x0), float(y0), float(x1), float(y1)))
    return segs


def _segment_length_px(x0: float, y0: float, x1: float, y1: float) -> float:
    return float(np.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2))


def _segments_are_shared(
    ax0: float, ay0: float, ax1: float, ay1: float,
    bx0: float, by0: float, bx1: float, by1: float,
    tol: float = _WALL_SHARED_TOLERANCE,
) -> bool:
    """Check if two segments are approximately the same undirected line segment."""
    def near(p1x: float, p1y: float, p2x: float, p2y: float) -> bool:
        return (abs(p1x - p2x) <= tol) and (abs(p1y - p2y) <= tol)
    return (near(ax0, ay0, bx0, by0) and near(ax1, ay1, bx1, by1)) or \
           (near(ax0, ay0, bx1, by1) and near(ax1, ay1, bx0, by0))


def compute_wall_segments(
    polygons: list,
    *,
    pixel_to_unit_scale: float = _PIXEL_TO_UNIT_FALLBACK,
    length_unit: str = "sqft",
    room_names: list[str] | None = None,
) -> list[list[dict]]:
    """
    Compute wall segments for each room polygon.

    For each room, extract exterior edges, compute real-world length, and detect
    segments shared with an adjacent room (shared wall identification, FR-005).

    Args:
        polygons: List of Shapely Polygons (post-fix, in pixel coordinates).
        pixel_to_unit_scale: Conversion factor: real_length = px_length * scale.
        length_unit: "sqft" | "ping" | "m2" (label only; scale must match).
        room_names: Optional list of room names for neighbor annotation.

    Returns:
        List of per-room wall segment dicts (matching WallSegmentSchema).
        One entry per polygon, in the same order as `polygons`.
    """
    if not polygons:
        return []

    names = room_names or [f"Room {i}" for i in range(len(polygons))]

    # Build all segments indexed by room
    all_room_segs: list[list[tuple[float, float, float, float]]] = []
    for poly in polygons:
        if hasattr(poly, "geoms"):
            parts = [g for g in poly.geoms if not g.is_empty and g.is_valid]
            poly = max(parts, key=lambda g: g.area) if parts else None
        segs = _extract_segments(poly) if poly is not None else []
        all_room_segs.append(segs)

    result: list[list[dict]] = []
    for room_i, segs_i in enumerate(all_room_segs):
        room_wall_segs: list[dict] = []
        for x0, y0, x1, y1 in segs_i:
            length_px = _segment_length_px(x0, y0, x1, y1)
            if length_px < 1.0:
                continue
            length_real = round(length_px * pixel_to_unit_scale, 3)
            seg_id = _segment_hash(x0, y0, x1, y1)

            # Check if this segment is shared with any other room
            is_shared = False
            neighbor_room_id: str | None = None
            neighbor_room_name: str | None = None
            for room_j, segs_j in enumerate(all_room_segs):
                if room_j == room_i:
                    continue
                for bx0, by0, bx1, by1 in segs_j:
                    if _segments_are_shared(x0, y0, x1, y1, bx0, by0, bx1, by1):
                        is_shared = True
                        neighbor_room_id = str(room_j)
                        neighbor_room_name = names[room_j] if room_j < len(names) else None
                        break
                if is_shared:
                    break

            room_wall_segs.append({
                "segment_id": seg_id,
                "length_real": length_real,
                "length_unit": length_unit,
                "coords_start": [round(x0, 2), round(y0, 2)],
                "coords_end": [round(x1, 2), round(y1, 2)],
                "is_shared": is_shared,
                "neighbor_room_id": neighbor_room_id,
                "neighbor_room_name": neighbor_room_name,
            })
        result.append(room_wall_segs)
    return result
