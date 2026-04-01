"""Shared pipeline utilities - merge, geom coords. Avoid circular imports."""
from __future__ import annotations

import logging
import re
from collections import defaultdict

from shapely.geometry import Polygon, box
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
    debug_overlay_mask = np.zeros((int(image_shape[0]), int(image_shape[1])), dtype=np.uint8)

    def _remove_door_symbol_area(poly_in: Polygon) -> Polygon:
        """
        Remove detected door symbol core from room polygon so wall/door marks
        are not included in room area allocation.
        """
        if poly_in is None or poly_in.is_empty or not poly_in.is_valid or not door_boxes_xyxy:
            return poly_in
        cut_boxes = []
        for x1, y1, x2, y2 in door_boxes_xyxy:
            bw = max(1, x2 - x1)
            bh = max(1, y2 - y1)
            inset = max(1, min(4, int(round(0.18 * min(bw, bh)))))
            cx1 = min(x2 - 1, x1 + inset)
            cy1 = min(y2 - 1, y1 + inset)
            cx2 = max(x1 + 1, x2 - inset)
            cy2 = max(y1 + 1, y2 - inset)
            if cx2 <= cx1 or cy2 <= cy1:
                continue
            cut_boxes.append(box(float(cx1), float(cy1), float(cx2), float(cy2)))
        if not cut_boxes:
            return poly_in
        try:
            cut_geom = unary_union(cut_boxes)
            if cut_geom.is_empty or not poly_in.intersects(cut_geom):
                return poly_in
            out = poly_in.difference(cut_geom).buffer(0)
        except Exception:
            return poly_in
        if out.is_empty or not out.is_valid:
            return poly_in
        if hasattr(out, "geoms"):
            parts = [g for g in out.geoms if g is not None and not g.is_empty and getattr(g, "is_valid", False)]
            if not parts:
                return poly_in
            out = max(parts, key=lambda g: float(getattr(g, "area", 0.0)))
        if out.is_empty or not out.is_valid or float(out.area) <= 1.0:
            return poly_in
        return out

    def _patch_with_door_boxes(poly_in: Polygon) -> Polygon | None:
        if not door_boxes_xyxy:
            return None
        if poly_in is None or poly_in.is_empty or not poly_in.is_valid:
            return None
        import cv2

        h, w = int(image_shape[0]), int(image_shape[1])
        mask = np.zeros((h, w), dtype=np.uint8)
        pts = np.array(
            [[int(round(x)), int(round(y))] for x, y in list(poly_in.exterior.coords)],
            dtype=np.int32,
        )
        if pts.shape[0] < 3:
            return None
        cv2.fillPoly(mask, [pts], 255)
        ring = cv2.morphologyEx(mask, cv2.MORPH_GRADIENT, np.ones((5, 5), np.uint8))
        patched = mask.copy()
        patched_count = 0
        for x1, y1, x2, y2 in door_boxes_xyxy:
            bw = max(1, x2 - x1)
            bh = max(1, y2 - y1)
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

            added = cv2.bitwise_and(bridge_mask, cv2.bitwise_not(roi))
            if int(np.sum(added > 0)) <= 0:
                # Priority 2 (fallback): directional close in local ROI.
                closed = cv2.morphologyEx(roi, cv2.MORPH_CLOSE, k, iterations=1)
                added = cv2.bitwise_and(closed, cv2.bitwise_not(roi))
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
            local_door = cv2.dilate(local_door, np.ones((7, 7), np.uint8), iterations=1)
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

    for poly in polygons:
        if poly is None or poly.is_empty or not poly.is_valid:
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

        final_with_door_removed = _remove_door_symbol_area(final_poly)
        if float(final_with_door_removed.area) < float(final_poly.area) - 1e-6:
            door_symbol_cut_polygons += 1
        if final_with_door_removed is not poly:
            changed += 1
        repaired_list.append(final_with_door_removed)

    meta["applied"] = bool(changed > 0)
    meta["changed_polygons"] = int(changed)
    meta["door_guided_patches"] = int(door_guided_patches)
    meta["door_bridge_line_count"] = int(len(door_bridge_segments))
    meta["door_bridge_segments"] = [list(seg) for seg in door_bridge_segments]
    meta["door_symbol_cut_polygons"] = int(door_symbol_cut_polygons)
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
