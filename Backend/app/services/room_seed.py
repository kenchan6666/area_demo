"""Production: 從閉合區域內部提取 room seed，供 constrained fill 使用。"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import List

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# 區域面積比例閾值：large > 12%, medium 3-12%, small < 3%
LARGE_SEED_MIN_RATIO = 0.12
MEDIUM_SEED_MIN_RATIO = 0.03
MEDIUM_SEED_MAX_RATIO = 0.12
SMALL_SEED_MAX_RATIO = 0.03

# distanceTransform 取 core：距離牆 > 此比例 * 區域等效半徑
CORE_DISTANCE_RATIO = 0.15
MIN_SEED_AREA_PX = 500
MIN_REGION_AREA_PX = 2000


@dataclass
class RoomSeed:
    """房間核心 seed。"""
    mask: np.ndarray
    seed_type: str  # large_room_seed | medium_room_seed | small_room_seed
    region_area: int
    area_ratio_main: float


def _compute_metrics(mask: np.ndarray, main_area: int) -> tuple[float, float]:
    """area_ratio_main, compactness."""
    area = int(np.sum(mask > 0))
    if main_area <= 0:
        return 0.0, 0.0
    ys, xs = np.where(mask > 0)
    if len(ys) < 2 or len(xs) < 2:
        return 0.0, 0.0
    x_min, x_max = int(xs.min()), int(xs.max())
    y_min, y_max = int(ys.min()), int(ys.max())
    bw = x_max - x_min + 1
    bh = y_max - y_min + 1
    bbox_area = max(1, bw * bh)
    compactness = area / bbox_area
    area_ratio_main = area / main_area
    return area_ratio_main, compactness


def generate_room_seeds(
    main_mask: np.ndarray,
    wall_map: np.ndarray,
    text_noise_mask: np.ndarray | None = None,
    symbol_noise_mask: np.ndarray | None = None,
    *,
    min_region_area: int = MIN_REGION_AREA_PX,
    min_seed_area: int = MIN_SEED_AREA_PX,
) -> List[RoomSeed]:
    """
    從 floor_space = main AND NOT wall 的連通區提取 room core 作為 seed。
    依區域面積分層：large / medium / small。
    若區域落入 text_noise/symbol_noise 過多則降權或跳過。
    """
    if main_mask is None or main_mask.size == 0 or wall_map is None or wall_map.size == 0:
        logger.info("room_seed: generate_room_seeds empty input")
        return []

    main_bin = (main_mask > 0).astype(np.uint8) * 255
    wall_bin = (wall_map > 0).astype(np.uint8) * 255
    floor_space = cv2.bitwise_and(main_bin, cv2.bitwise_not(wall_bin))
    main_area = int(np.sum(main_bin > 0))
    if main_area <= 0:
        return []

    num_cc, labels, stats, _ = cv2.connectedComponentsWithStats(floor_space, connectivity=8)
    seeds: List[RoomSeed] = []
    for i in range(1, num_cc):
        region_area = stats[i, cv2.CC_STAT_AREA]
        if region_area < min_region_area:
            continue
        region_mask = (labels == i).astype(np.uint8) * 255

        # 檢查是否在 noise 區
        if text_noise_mask is not None and text_noise_mask.size > 0:
            overlap = int(np.sum((region_mask > 0) & (text_noise_mask > 0)))
            if overlap > region_area * 0.5:
                logger.debug("room_seed: region %d overlap text_noise %.1f%% skip", i, 100 * overlap / region_area)
                continue
        if symbol_noise_mask is not None and symbol_noise_mask.size > 0:
            overlap = int(np.sum((region_mask > 0) & (symbol_noise_mask > 0)))
            if overlap > region_area * 0.5:
                logger.debug("room_seed: region %d overlap symbol_noise %.1f%% skip", i, 100 * overlap / region_area)
                continue

        # distanceTransform 找內部距牆最遠的點
        dist = cv2.distanceTransform(region_mask, cv2.DIST_L2, 5)
        equiv_radius = (region_area / np.pi) ** 0.5
        thresh_dist = max(2.0, equiv_radius * CORE_DISTANCE_RATIO)
        core_mask = (dist > thresh_dist).astype(np.uint8) * 255

        core_area = int(np.sum(core_mask > 0))
        if core_area < min_seed_area:
            # fallback: 取質心附近小塊
            ys, xs = np.where(region_mask > 0)
            cy, cx = int(ys.mean()), int(xs.mean())
            r = max(5, int(equiv_radius * 0.2))
            core_mask = np.zeros_like(region_mask)
            y1 = max(0, cy - r)
            y2 = min(region_mask.shape[0], cy + r + 1)
            x1 = max(0, cx - r)
            x2 = min(region_mask.shape[1], cx + r + 1)
            core_mask[y1:y2, x1:x2] = 255
            core_mask = cv2.bitwise_and(core_mask, region_mask)
            core_area = int(np.sum(core_mask > 0))

        if core_area < min_seed_area:
            continue

        area_ratio = region_area / main_area

        if area_ratio >= LARGE_SEED_MIN_RATIO:
            seed_type = "large_room_seed"
        elif area_ratio >= MEDIUM_SEED_MIN_RATIO and area_ratio <= MEDIUM_SEED_MAX_RATIO:
            seed_type = "medium_room_seed"
        elif area_ratio <= SMALL_SEED_MAX_RATIO:
            seed_type = "small_room_seed"
        else:
            # 中間地帶：3%-12% 偏 medium
            seed_type = "medium_room_seed"

        seeds.append(RoomSeed(
            mask=core_mask,
            seed_type=seed_type,
            region_area=region_area,
            area_ratio_main=area_ratio,
        ))
        logger.info(
            "room_seed: region %d area=%d ar=%.4f -> %s",
            i, region_area, area_ratio, seed_type,
        )

    logger.info("room_seed: generate_room_seeds done seeds=%d (large=%d medium=%d small=%d)",
        len(seeds),
        sum(1 for s in seeds if s.seed_type == "large_room_seed"),
        sum(1 for s in seeds if s.seed_type == "medium_room_seed"),
        sum(1 for s in seeds if s.seed_type == "small_room_seed"),
    )
    return seeds
