"""Production: 合併相鄰 large/open 空間，避免 LIVING & DINING 被錯拆成多塊。"""
from __future__ import annotations

import logging
from typing import TYPE_CHECKING, List

import cv2
import numpy as np

if TYPE_CHECKING:
    from app.services.room.tiering import RoomTieringResult, TieredRoomCandidate

logger = logging.getLogger(__name__)

# 相鄰判定：dilate 後 overlap 像素數 > 此閾值視為相鄰
ADJACENCY_DILATE_PX = 3
ADJACENCY_MIN_OVERLAP_PX = 50


def _masks_adjacent(m1: np.ndarray, m2: np.ndarray) -> bool:
    """兩 mask 是否相鄰（擴張後有 overlap）。"""
    if m1 is None or m2 is None or m1.size == 0 or m2.size == 0:
        return False
    if m1.shape != m2.shape:
        return False
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ADJACENCY_DILATE_PX * 2 + 1, ADJACENCY_DILATE_PX * 2 + 1))
    d1 = cv2.dilate((m1 > 0).astype(np.uint8), k)
    d2 = cv2.dilate((m2 > 0).astype(np.uint8), k)
    overlap = int(np.sum((d1 > 0) & (d2 > 0)))
    return overlap >= ADJACENCY_MIN_OVERLAP_PX


def _merge_masks(masks: List[np.ndarray]) -> np.ndarray:
    """多個 mask 取 union。"""
    if not masks:
        return np.array([], dtype=np.uint8)
    out = np.zeros_like(masks[0], dtype=np.uint8)
    for m in masks:
        if m is not None and m.size > 0:
            out = np.maximum(out, (m > 0).astype(np.uint8) * 255)
    return out


def merge_adjacent_large_candidates(
    tiering_result: "RoomTieringResult",
    main_mask: np.ndarray,
    image_size: tuple[int, int],
    *,
    floorplan_type: str | None = None,
) -> tuple["RoomTieringResult", int]:
    """
    合併相鄰的 large_space 候選，保護 LIVING & DINING 等大主空間不被拆碎。
    返回 (修改後的 tiering_result, merged_count)。
    """
    from app.services.room.tiering import TieredRoomCandidate, _compute_metrics, _masks_to_polygons_simple

    large = list(tiering_result.large_space_rooms)
    if len(large) < 2:
        return tiering_result, 0
    fp = (floorplan_type or "").strip().lower()
    if fp in {"open_large_space_weak_closed", "clean_labeled_floorplan"}:
        logger.info(
            "room_merge: skip merge_adjacent_large_candidates for floorplan_type=%s large_count=%d",
            floorplan_type,
            len(large),
        )
        return tiering_result, 0

    img_h, img_w = image_size
    main_area = int(np.sum(main_mask > 0)) if main_mask is not None else 1
    merged_count = 0

    parent = list(range(len(large)))

    def find(x: int) -> int:
        if parent[x] != x:
            parent[x] = find(parent[x])
        return parent[x]

    def union(a: int, b: int) -> None:
        pa, pb = find(a), find(b)
        if pa != pb:
            parent[pa] = pb

    for i in range(len(large)):
        for j in range(i + 1, len(large)):
            if _masks_adjacent(large[i].mask, large[j].mask):
                union(i, j)

    groups: dict[int, list[int]] = {}
    for i in range(len(large)):
        p = find(i)
        groups.setdefault(p, []).append(i)

    new_large: List[TieredRoomCandidate] = []
    for _, indices in groups.items():
        if len(indices) == 1:
            new_large.append(large[indices[0]])
            continue
        combined_mask = _merge_masks([large[i].mask for i in indices])
        met = _compute_metrics(combined_mask, main_area, img_h, img_w)

        too_large_any = met["area_ratio_main"] >= 0.55
        too_large_weak_open = (fp == "open_large_space_weak_closed" and met["area_ratio_main"] >= 0.50)
        if too_large_any or too_large_weak_open:
            logger.info(
                "room_merge: skip merge group=%d ar=%.4f floorplan_type=%s (too large)",
                len(indices),
                met["area_ratio_main"],
                floorplan_type or "default",
            )
            for idx in indices:
                new_large.append(large[idx])
            continue

        merged_count += len(indices) - 1
        polys = _masks_to_polygons_simple([combined_mask])
        poly = polys[0] if polys else None
        new_large.append(TieredRoomCandidate(
            mask=combined_mask,
            polygon=poly,
            tier="large_space",
            area_ratio_main=met["area_ratio_main"],
            compactness=met["compactness"],
            edge_touches=met["edge_touches"],
        ))
        logger.info(
            "room_merge: merged %d large_space into one (ar=%.4f comp=%.2f)",
            len(indices),
            met["area_ratio_main"],
            met["compactness"],
        )

    tiering_result.large_space_rooms = new_large
    logger.info(
        "room_merge: merge_adjacent_large_candidates done merged_count=%d large_before=%d large_after=%d",
        merged_count,
        len(large),
        len(new_large),
    )
    return tiering_result, merged_count

