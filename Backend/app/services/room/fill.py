"""Room fill / grow：以房間候選為 seed，在主體 mask 內受限生長至牆體邊界。
生長不得穿過牆體、不得侵入其他房間。目標：讓房間儘量填滿其閉合空間。

Production refactor: grow_rooms_from_seeds 支援以 RoomSeed 為起點的分層 constrained fill。
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import TYPE_CHECKING, List

import cv2
import numpy as np

if TYPE_CHECKING:
    from app.services.room_seed import RoomSeed
    from app.services.room.tiering import RoomTieringResult, TieredRoomCandidate

logger = logging.getLogger(__name__)

SEED_MAX_ITER = {
    "large_room_seed": 60,
    "medium_room_seed": 50,
    "small_room_seed": 15,
}


def growable_region_stats(
    main_mask: np.ndarray,
    wall_mask: np.ndarray | None,
) -> dict[str, int]:
    if main_mask is None or main_mask.size == 0:
        return {"main_px": 0, "wall_px": 0, "growable_px": 0}
    h, w = main_mask.shape[:2]
    main_binary = (main_mask > 0).astype(np.uint8) * 255
    main_px = int(np.sum(main_binary > 0))
    if wall_mask is None or wall_mask.size == 0:
        return {"main_px": main_px, "wall_px": 0, "growable_px": main_px}
    wall_binary = (wall_mask > 0).astype(np.uint8) * 255
    if wall_binary.shape != main_binary.shape:
        return {"main_px": main_px, "wall_px": 0, "growable_px": main_px}
    wall_px = int(np.sum(wall_binary > 0))
    wall_eroded = cv2.erode(wall_binary, np.ones((3, 3), np.uint8))
    growable = cv2.bitwise_and(main_binary, cv2.bitwise_not(wall_eroded))
    growable_px = int(np.sum(growable > 0))
    return {"main_px": main_px, "wall_px": wall_px, "growable_px": growable_px}


@dataclass
class FillStats:
    room_index: int
    before_px: int
    after_px: int
    growth_px: int
    stopped_by_wall: int
    stopped_by_neighbour: int
    iterations: int
    stopped_by_body_boundary: int = 0
    pixels_clipped_to_body_final: int = 0


def _grow_rooms_with_competitive_claim(
    room_masks: List[np.ndarray],
    main_binary: np.ndarray,
    wall_binary: np.ndarray,
    growable: np.ndarray,
    *,
    max_iterations: int,
    max_iterations_per_room: List[int] | None,
    kernel: np.ndarray,
) -> tuple[List[np.ndarray], List[FillStats]]:
    """Concurrent growth with conflict freezing to avoid cross-room bleeding."""
    h, w = main_binary.shape[:2]
    n = len(room_masks)
    owner = np.full((h, w), -1, dtype=np.int32)

    before_counts = [0] * n
    stop_wall = [0] * n
    stop_neighbour = [0] * n
    stop_body = [0] * n
    max_iters = [
        max_iterations_per_room[i] if max_iterations_per_room and i < len(max_iterations_per_room) else max_iterations
        for i in range(n)
    ]

    for idx, rm in enumerate(room_masks):
        if rm is None or rm.size == 0:
            continue
        seed = (rm > 0).astype(np.uint8) * 255
        seed = cv2.bitwise_and(seed, growable)
        before_counts[idx] = int(np.sum(seed > 0))
        if before_counts[idx] <= 0:
            continue
        s = seed > 0
        empty = s & (owner == -1)
        owner[empty] = idx
        conflict = s & (owner != -1) & (owner != idx)
        owner[conflict] = -2
    owner[owner == -2] = -1

    iter_used = [0] * n
    for _ in range(max(1, max(max_iters) if max_iters else max_iterations)):
        occupied = (owner >= 0).astype(np.uint8) * 255
        proposals = np.full((h, w), -1, dtype=np.int32)
        any_accepted = False
        any_proposed = False
        for idx in range(n):
            if before_counts[idx] <= 0:
                continue
            if iter_used[idx] >= max_iters[idx]:
                continue
            current = (owner == idx).astype(np.uint8) * 255
            if int(np.sum(current > 0)) <= 0:
                continue
            potential = cv2.dilate(current, kernel)
            blocked_outside = cv2.bitwise_and(potential, cv2.bitwise_not(main_binary))
            stop_body[idx] += int(np.sum(blocked_outside > 0))
            stop_wall[idx] += int(np.sum(cv2.bitwise_and(potential, wall_binary) > 0))
            stop_neighbour[idx] += int(np.sum(cv2.bitwise_and(potential, occupied) > 0))
            frontier = cv2.bitwise_and(potential, main_binary)
            frontier = cv2.bitwise_and(frontier, growable)
            frontier = cv2.bitwise_and(frontier, cv2.bitwise_not(occupied))
            f = frontier > 0
            if not np.any(f):
                continue
            any_proposed = True
            empty = f & (proposals == -1)
            proposals[empty] = idx
            conflict = f & (proposals != -1) & (proposals != idx)
            proposals[conflict] = -2
        if not any_proposed:
            break
        for idx in range(n):
            add = proposals == idx
            if np.any(add):
                owner[add] = idx
                iter_used[idx] += 1
                any_accepted = True
        if not any_accepted:
            break

    filled: List[np.ndarray] = []
    stats: List[FillStats] = []
    for idx in range(n):
        mask = (owner == idx).astype(np.uint8) * 255
        before_final = int(np.sum(mask > 0))
        mask = cv2.bitwise_and(mask, main_binary)
        after_px = int(np.sum(mask > 0))
        filled.append(mask)
        stats.append(
            FillStats(
                room_index=idx,
                before_px=before_counts[idx],
                after_px=after_px,
                growth_px=after_px - before_counts[idx],
                stopped_by_wall=stop_wall[idx],
                stopped_by_neighbour=stop_neighbour[idx],
                iterations=iter_used[idx],
                stopped_by_body_boundary=stop_body[idx],
                pixels_clipped_to_body_final=max(0, before_final - after_px),
            )
        )
    return filled, stats


def grow_rooms_within_walls(
    room_masks: List[np.ndarray],
    main_mask: np.ndarray,
    wall_mask: np.ndarray,
    *,
    max_iterations: int = 50,
    max_iterations_per_room: List[int] | None = None,
    strict_wall_block: bool = False,
    competitive_claim: bool = False,
) -> tuple[List[np.ndarray], List[FillStats]]:
    if not room_masks or main_mask is None or main_mask.size == 0:
        logger.info("room_fill: grow_rooms_within_walls empty input")
        return [], []

    h, w = main_mask.shape[:2]
    main_binary = (main_mask > 0).astype(np.uint8) * 255
    wall_binary = (wall_mask > 0).astype(np.uint8) * 255 if wall_mask is not None and wall_mask.size > 0 else np.zeros((h, w), dtype=np.uint8)
    if int(np.sum(wall_binary > 0)) > 0:
        if strict_wall_block:
            wall_block = cv2.dilate(wall_binary, np.ones((3, 3), np.uint8), iterations=1)
        else:
            wall_block = cv2.erode(wall_binary, np.ones((3, 3), np.uint8))
    else:
        wall_block = wall_binary
    growable = cv2.bitwise_and(main_binary, cv2.bitwise_not(wall_block))
    unclaimed = growable.copy()
    all_rooms_union = np.zeros_like(main_binary)
    for m in room_masks:
        if m is not None and m.size > 0:
            all_rooms_union = np.maximum(all_rooms_union, (m > 0).astype(np.uint8) * 255)
    unclaimed_px = int(np.sum(cv2.bitwise_and(unclaimed, cv2.bitwise_not(all_rooms_union)) > 0))

    filled: List[np.ndarray] = []
    stats_list: List[FillStats] = []
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))

    logger.info(
        "room_fill: grow_rooms_within_walls start n=%d main_px=%d wall_px=%d growable_px=%d unclaimed_px=%d",
        len(room_masks), int(np.sum(main_binary > 0)), int(np.sum(wall_binary > 0)), int(np.sum(growable > 0)), unclaimed_px,
    )
    if competitive_claim:
        logger.info("room_fill: grow_rooms_within_walls mode=competitive_claim")
        return _grow_rooms_with_competitive_claim(
            room_masks,
            main_binary,
            wall_binary,
            growable,
            max_iterations=max_iterations,
            max_iterations_per_room=max_iterations_per_room,
            kernel=kernel,
        )

    for idx, rm in enumerate(room_masks):
        if rm is None or rm.size == 0:
            filled.append(rm)
            stats_list.append(FillStats(idx, 0, 0, 0, 0, 0, 0, 0, 0))
            continue
        seed = (rm > 0).astype(np.uint8) * 255
        seed = cv2.bitwise_and(seed, growable)
        before_px = int(np.sum(seed > 0))
        if before_px == 0:
            logger.info("room_fill: room[%d] seed empty after growable& (seed was %d px) SKIP", idx, int(np.sum(rm > 0)))
            filled.append(seed)
            stats_list.append(FillStats(idx, 0, 0, 0, 0, 0, 0, 0, 0))
            continue

        other_union = np.zeros_like(main_binary)
        for j, m in enumerate(room_masks):
            if j == idx:
                continue
            if m is not None and m.size > 0:
                other_union = np.maximum(other_union, (m > 0).astype(np.uint8) * 255)
        for j in range(len(filled)):
            if filled[j] is not None and filled[j].size > 0:
                other_union = np.maximum(other_union, (filled[j] > 0).astype(np.uint8) * 255)

        current = seed.copy()
        stop_wall = 0
        stop_neighbour = 0
        last_iter = 0
        max_it = max_iterations_per_room[idx] if max_iterations_per_room and idx < len(max_iterations_per_room) else max_iterations
        stop_body = 0
        for it in range(max_it):
            potential = cv2.dilate(current, kernel)
            blocked_outside = cv2.bitwise_and(potential, cv2.bitwise_not(main_binary))
            stop_body += int(np.sum(blocked_outside > 0))
            dilated = cv2.bitwise_and(potential, main_binary)
            dilated = cv2.bitwise_and(dilated, growable)
            dilated = cv2.bitwise_and(dilated, cv2.bitwise_not(other_union))

            new_px = int(np.sum(dilated > 0))
            old_px = int(np.sum(current > 0))
            if new_px <= old_px:
                potential2 = cv2.dilate(current, kernel)
                potential2 = cv2.bitwise_and(potential2, main_binary)
                stop_wall += int(np.sum(cv2.bitwise_and(potential2, wall_binary) > 0))
                stop_neighbour += int(np.sum(cv2.bitwise_and(potential2, other_union) > 0))
                break
            current = dilated
            last_iter = it + 1

        before_final = int(np.sum(current > 0))
        current = cv2.bitwise_and(current, main_binary)
        pixels_clipped_final = max(0, before_final - int(np.sum(current > 0)))
        after_px = int(np.sum(current > 0))
        growth_px = after_px - before_px
        filled.append(current)
        stats_list.append(FillStats(
            room_index=idx,
            before_px=before_px,
            after_px=after_px,
            growth_px=growth_px,
            stopped_by_wall=stop_wall,
            stopped_by_neighbour=stop_neighbour,
            iterations=last_iter,
            stopped_by_body_boundary=stop_body,
            pixels_clipped_to_body_final=pixels_clipped_final,
        ))
        logger.info(
            "room_fill: room[%d] before=%d after=%d growth=%d stopped_wall~%d stopped_neighbour~%d iter=%d",
            idx, before_px, after_px, growth_px, stop_wall, stop_neighbour, last_iter,
        )

    total_growth = sum(s.growth_px for s in stats_list)
    total_stop_wall = sum(s.stopped_by_wall for s in stats_list)
    total_stop_neighbour = sum(s.stopped_by_neighbour for s in stats_list)
    total_stop_body = sum(getattr(s, "stopped_by_body_boundary", 0) for s in stats_list)
    total_clip_body = sum(getattr(s, "pixels_clipped_to_body_final", 0) for s in stats_list)
    logger.info(
        "room_fill: grow_rooms_within_walls done filled_count=%d total_growth_px=%d stopped_by_wall~%d stopped_by_neighbour~%d "
        "stopped_by_body_boundary~%d pixels_clipped_to_body_final~%d",
        len(filled),
        total_growth,
        total_stop_wall,
        total_stop_neighbour,
        total_stop_body,
        total_clip_body,
    )
    return filled, stats_list


def grow_rooms_from_seeds(
    seeds: List["RoomSeed"],
    main_mask: np.ndarray,
    wall_mask: np.ndarray,
    *,
    strict_wall_block: bool = False,
    large_seed_max_iter_override: int | None = None,
    competitive_claim: bool = True,
) -> tuple[List[np.ndarray], List[FillStats]]:
    if not seeds or main_mask is None or main_mask.size == 0:
        logger.info("room_fill: grow_rooms_from_seeds empty input")
        return [], []

    room_masks = [s.mask for s in seeds]
    max_iters_list = [SEED_MAX_ITER.get(s.seed_type, 50) for s in seeds]
    if large_seed_max_iter_override is not None and large_seed_max_iter_override > 0:
        max_iters_list = [
            min(mi, int(large_seed_max_iter_override)) if s.seed_type == "large_room_seed" else mi
            for s, mi in zip(seeds, max_iters_list)
        ]
    logger.info(
        "room_fill: grow_rooms_from_seeds n=%d types=%s max_iters=%s",
        len(seeds),
        [s.seed_type for s in seeds],
        max_iters_list,
    )
    return grow_rooms_within_walls(
        room_masks,
        main_mask,
        wall_mask,
        max_iterations=max(max_iters_list),
        max_iterations_per_room=max_iters_list,
        strict_wall_block=strict_wall_block,
        competitive_claim=competitive_claim,
    )


def _candidate_passes_fill_gate(c: "TieredRoomCandidate", img_h: int, img_w: int) -> tuple[bool, str, int]:
    from app.core.config import (
        get_min_bbox_height,
        get_min_bbox_width,
        get_min_room_area_px,
        get_min_short_side,
    )
    min_area = get_min_room_area_px()
    min_bw = get_min_bbox_width()
    min_bh = get_min_bbox_height()
    min_short = get_min_short_side()
    area = int(np.sum(c.mask > 0)) if c.mask is not None and c.mask.size > 0 else 0
    ys, xs = np.where(c.mask > 0) if c.mask is not None and c.mask.size > 0 else ([], [])
    if len(ys) < 2 or len(xs) < 2:
        return False, "empty_or_tiny_mask", 0
    bw = int(xs.max() - xs.min()) + 1
    bh = int(ys.max() - ys.min()) + 1
    short_side = min(bw, bh)
    if c.tier == "small_space":
        if area < min_area:
            return False, "small_space_area_below_min", 0
        if short_side < max(4, min_short // 2):
            return False, "small_space_bbox_too_tiny", 0
        return True, "small_space_limited_fill", 12
    if c.tier == "strong_closed":
        if area < min_area:
            return False, "area_below_min", 0
        if bw < min_bw or bh < min_bh:
            return False, "bbox_below_min", 0
        if short_side < min_short:
            return False, "short_side_below_min", 0
        return True, "", 50
    if c.tier == "large_space":
        if area < min_area:
            return False, "area_below_min", 0
        if bw < min_bw or bh < min_bh:
            return False, "bbox_below_min", 0
        if short_side < min_short:
            return False, "short_side_below_min", 0
        return True, "large_space_full_fill", 60
    return False, "unknown_tier", 0


def fill_room_candidates_from_tiered(
    tiering_result: "RoomTieringResult",
    main_mask: np.ndarray,
    wall_mask: np.ndarray,
    image_size: tuple[int, int],
    *,
    max_iterations: int = 50,
    strict_wall_block: bool = False,
    competitive_claim: bool = False,
) -> tuple["RoomTieringResult", List["FillStats"], dict, dict[int, "FillStats"]]:
    from app.services.room.tiering import RoomTieringResult, TieredRoomCandidate, _masks_to_polygons_simple

    img_h, img_w = image_size
    all_candidates = (
        tiering_result.strong_closed_rooms
        + tiering_result.large_space_rooms
        + tiering_result.small_space_rooms
    )
    if not all_candidates:
        return tiering_result, [], {"fill_tiers": [], "skip_tiers": [], "skip_reasons": {}}, {}

    to_fill: List[tuple[int, TieredRoomCandidate, int]] = []
    skip_reasons: dict = {}
    for idx, c in enumerate(all_candidates):
        do_fill, reason, max_iter = _candidate_passes_fill_gate(c, img_h, img_w)
        if do_fill:
            to_fill.append((idx, c, max_iter))
        else:
            skip_reasons[idx] = reason if reason else "unknown"

    fill_tiers = list(dict.fromkeys([c.tier for _, c, _ in to_fill]))
    skip_tiers = list(dict.fromkeys([c.tier for idx, c in enumerate(all_candidates) if idx not in [i for i, _, _ in to_fill]]))

    if not to_fill:
        logger.info(
            "room_fill: fill_room_candidates_from_tiered SKIP all fill_tiers=%s skip_tiers=%s skip_reasons=%s",
            fill_tiers, skip_tiers, skip_reasons,
        )
        return tiering_result, [], {"fill_tiers": [], "skip_tiers": list(dict.fromkeys([c.tier for c in all_candidates])), "skip_reasons": skip_reasons}, {}

    masks_to_fill = [c.mask for _, c, _ in to_fill]
    max_iters_list = [mi for _, _, mi in to_fill]
    filled_masks, stats_list = grow_rooms_within_walls(
        masks_to_fill, main_mask, wall_mask,
        max_iterations=max(max_iters_list) if max_iters_list else 50,
        max_iterations_per_room=max_iters_list,
        strict_wall_block=strict_wall_block,
        competitive_claim=competitive_claim,
    )
    stats_by_idx: dict[int, tuple[np.ndarray, "FillStats"]] = {}
    for i, (idx, c, mi) in enumerate(to_fill):
        if i < len(filled_masks) and filled_masks[i] is not None:
            c.mask = filled_masks[i]
        if i < len(stats_list):
            stats_by_idx[idx] = (filled_masks[i] if i < len(filled_masks) else c.mask, stats_list[i])

    polys = _masks_to_polygons_simple([c.mask for c in all_candidates])
    for i, c in enumerate(all_candidates):
        if i < len(polys) and polys[i] is not None:
            c.polygon = polys[i]

    total_stats = [st for _, st in stats_by_idx.values()]
    fill_stats_by_idx = {idx: st for idx, (_, st) in stats_by_idx.items()}
    total_growth = sum(s.growth_px for s in total_stats)
    logger.info(
        "room_fill: fill_room_candidates_from_tiered fill_tiers=%s skip_tiers=%s filled=%d total_growth=%d skip_reasons=%s",
        fill_tiers, skip_tiers, len(to_fill), total_growth, skip_reasons,
    )
    return tiering_result, total_stats, {"fill_tiers": fill_tiers, "skip_tiers": skip_tiers, "skip_reasons": skip_reasons}, fill_stats_by_idx

