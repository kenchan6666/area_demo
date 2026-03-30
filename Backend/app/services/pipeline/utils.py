"""Shared pipeline utilities - merge, geom coords. Avoid circular imports."""
from __future__ import annotations

import logging
import re
from collections import defaultdict

from shapely.geometry import Polygon
from shapely.ops import unary_union
import numpy as np

logger = logging.getLogger(__name__)

# 同名多邊形視為「同一房間過分割碎片」才合併：須有面積重疊（鄰房僅共邊則 intersection 面積為 0，不合併）
_MERGE_OVERLAP_MIN_ABS_PX2 = 25.0
_MERGE_OVERLAP_MIN_RATIO = 0.02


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
