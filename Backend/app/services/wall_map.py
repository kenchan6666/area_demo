"""Production: wall_map 生成與門洞橋接。供 splitter 和 fill 使用。"""
from __future__ import annotations

import logging
from dataclasses import dataclass

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# 門洞橋接：局部 close kernel（簡化版，不做骨架端點檢測）
DOOR_BRIDGE_KERNEL = 5
MAX_DOOR_BRIDGE_ITER = 2

# clean_labeled：預設極保守門橋（由 pipeline 分級加強）
CLEAN_LABELED_BRIDGE_DEFAULT_KERNEL = 3
CLEAN_LABELED_BRIDGE_DEFAULT_ITER = 1

# clean_labeled_floorplan：幾何 seed 不足時在未橋接牆上逐級加強（勿一開始用 7×3）
CLEAN_LABELED_BRIDGE_ESCALATION: list[tuple[int, int]] = [
    (5, 1),
    (5, 2),
    (7, 2),
    (7, 3),
]

# clean_labeled：依序嘗試的牆圖策略（profile, light_for_cc, bridge_k, bridge_i）
CLEAN_LABELED_WALL_SEED_TRIES: list[tuple[str, bool, int, int]] = [
    ("edge", False, CLEAN_LABELED_BRIDGE_DEFAULT_KERNEL, CLEAN_LABELED_BRIDGE_DEFAULT_ITER),
    ("edge_light", False, CLEAN_LABELED_BRIDGE_DEFAULT_KERNEL, CLEAN_LABELED_BRIDGE_DEFAULT_ITER),
    ("edge", False, CLEAN_LABELED_BRIDGE_DEFAULT_KERNEL, 0),
    ("edge_light", False, CLEAN_LABELED_BRIDGE_DEFAULT_KERNEL, 0),
    ("cc_light", True, CLEAN_LABELED_BRIDGE_DEFAULT_KERNEL, 0),
    ("cc", False, CLEAN_LABELED_BRIDGE_DEFAULT_KERNEL, 0),
]


@dataclass
class StructureOutput:
    """結構預處理輸出：分離牆體與噪聲。"""
    structure_binary: np.ndarray
    wall_map: np.ndarray
    text_noise_mask: np.ndarray
    symbol_noise_mask: np.ndarray


def _clean_labeled_edge_wall_map(
    gray: np.ndarray,
    *,
    dilate_iters: int = 2,
    close_kernel: int = 3,
) -> np.ndarray:
    """
    以邊緣為主的牆圖：避免 Otsu+CC 將整張圖連成單一前景而 wall≈全圖。
    適用線條型平面圖（clean_labeled）。
    """
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    med = float(np.median(blur))
    lo = int(max(8, min(80, 0.35 * med)))
    hi = int(min(220, max(lo + 10, 1.55 * med)))
    edges = cv2.Canny(blur, lo, hi)
    k3 = np.ones((3, 3), np.uint8)
    w = cv2.dilate(edges, k3, iterations=max(1, dilate_iters))
    if close_kernel >= 3:
        ck = np.ones((close_kernel, close_kernel), np.uint8)
        w = cv2.morphologyEx(w, cv2.MORPH_CLOSE, ck, iterations=1)
    return w


def build_structure_output(
    image: np.ndarray,
    floorplan_type: str | None = None,
    *,
    light: bool = False,
    wall_profile: str | None = None,
) -> StructureOutput:
    """
    從灰度圖產出 StructureOutput：structure_binary、wall_map、text_noise_mask、symbol_noise_mask。
    wall_profile（僅 clean_labeled_floorplan）：
      - edge / edge_light：Canny 邊緣牆圖（預設解決 wall_ratio≈1）
      - cc / cc_light：沿用連通域 wall_out + morphology（cc_light 等同 light=True 的形態學）
    非 clean_labeled 時忽略 wall_profile。
    """
    if image is None or image.size == 0:
        raise ValueError("Input image is empty")
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()
    if gray.dtype != np.uint8:
        gray = (gray > 0).astype(np.uint8) * 255

    # 1. 基礎二值
    _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    structure_binary = binary.copy()

    # 2. 收集文字/符號噪聲 mask（過濾掉的 CC）
    h, w = binary.shape[:2]
    img_area = h * w
    min_cc_area = max(250, int(img_area * 0.0005))
    text_noise = np.zeros_like(binary)
    symbol_noise = np.zeros_like(binary)

    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    wall_out = np.zeros_like(binary)
    for i in range(1, num_labels):
        area = stats[i, cv2.CC_STAT_AREA]
        bw = stats[i, cv2.CC_STAT_WIDTH]
        bh = stats[i, cv2.CC_STAT_HEIGHT]
        bbox_area = max(1, bw * bh)
        compactness = area / bbox_area
        aspect = max(bw, bh) / max(1, min(bw, bh))

        if area < min_cc_area:
            symbol_noise[labels == i] = 255
            continue
        if area < 800 and (aspect > 8 or aspect < 0.12):
            text_noise[labels == i] = 255
            continue
        if area < 600 and compactness > 0.75 and bbox_area < 900:
            symbol_noise[labels == i] = 255
            continue
        wall_out[labels == i] = 255

    # 3. wall_map
    if floorplan_type == "clean_labeled_floorplan":
        wp = wall_profile or ("edge_light" if light else "edge")
        if wp == "edge_light":
            wall_map = _clean_labeled_edge_wall_map(gray, dilate_iters=1, close_kernel=0)
            logger.info(
                "wall_map: clean_labeled edge_light wall_px=%d (%.2f%% of image)",
                int(np.sum(wall_map > 0)),
                100.0 * float(np.sum(wall_map > 0)) / float(img_area),
            )
        elif wp == "edge":
            wall_map = _clean_labeled_edge_wall_map(gray, dilate_iters=2, close_kernel=3)
            logger.info(
                "wall_map: clean_labeled edge wall_px=%d (%.2f%% of image)",
                int(np.sum(wall_map > 0)),
                100.0 * float(np.sum(wall_map > 0)) / float(img_area),
            )
        elif wp in ("cc", "cc_light"):
            use_light = wp == "cc_light" or light
            if use_light:
                ko, kc, kd = 3, 5, 1
            else:
                ko, kc, kd = 3, 6, 1
            kernel_open = np.ones((ko, ko), np.uint8)
            opened = cv2.morphologyEx(wall_out, cv2.MORPH_OPEN, kernel_open)
            kernel_close = np.ones((kc, kc), np.uint8)
            walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close)
            kernel_dilate = np.ones((kd, kd), np.uint8)
            wall_map = cv2.dilate(walls_closed, kernel_dilate, iterations=1)
            logger.info(
                "wall_map: clean_labeled cc wall profile=%s ko=%d kc=%d kd=%d wall_px=%d",
                wp,
                ko,
                kc,
                kd,
                int(np.sum(wall_map > 0)),
            )
        else:
            wall_map = _clean_labeled_edge_wall_map(gray, dilate_iters=2, close_kernel=3)
            logger.warning("wall_map: unknown wall_profile=%r for clean_labeled, using edge", wp)
    elif light:
        ko, kc, kd = 3, 5, 1
        kernel_open = np.ones((ko, ko), np.uint8)
        opened = cv2.morphologyEx(wall_out, cv2.MORPH_OPEN, kernel_open)
        kernel_close = np.ones((kc, kc), np.uint8)
        walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close)
        kernel_dilate = np.ones((kd, kd), np.uint8)
        wall_map = cv2.dilate(walls_closed, kernel_dilate, iterations=1)
    elif floorplan_type == "thick_walls_clear_closed":
        ko, kc, kd = 4, 11, 3
        kernel_open = np.ones((ko, ko), np.uint8)
        opened = cv2.morphologyEx(wall_out, cv2.MORPH_OPEN, kernel_open)
        kernel_close = np.ones((kc, kc), np.uint8)
        walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close)
        kernel_dilate = np.ones((kd, kd), np.uint8)
        wall_map = cv2.dilate(walls_closed, kernel_dilate, iterations=1)
    elif floorplan_type == "text_noise_fine_lines":
        ko, kc, kd = 3, 5, 1
        kernel_open = np.ones((ko, ko), np.uint8)
        opened = cv2.morphologyEx(wall_out, cv2.MORPH_OPEN, kernel_open)
        kernel_close = np.ones((kc, kc), np.uint8)
        walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close)
        kernel_dilate = np.ones((kd, kd), np.uint8)
        wall_map = cv2.dilate(walls_closed, kernel_dilate, iterations=1)
    elif floorplan_type == "open_large_space_weak_closed":
        ko, kc, kd = 3, 9, 2
        kernel_open = np.ones((ko, ko), np.uint8)
        opened = cv2.morphologyEx(wall_out, cv2.MORPH_OPEN, kernel_open)
        kernel_close = np.ones((kc, kc), np.uint8)
        walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close)
        kernel_dilate = np.ones((kd, kd), np.uint8)
        wall_map = cv2.dilate(walls_closed, kernel_dilate, iterations=1)
    else:
        ko, kc, kd = 4, 9, 3
        kernel_open = np.ones((ko, ko), np.uint8)
        opened = cv2.morphologyEx(wall_out, cv2.MORPH_OPEN, kernel_open)
        kernel_close = np.ones((kc, kc), np.uint8)
        walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close)
        kernel_dilate = np.ones((kd, kd), np.uint8)
        wall_map = cv2.dilate(walls_closed, kernel_dilate, iterations=1)

    logger.info(
        "wall_map: build_structure_output type=%s wall_px=%d text_noise_px=%d symbol_noise_px=%d",
        floorplan_type or "default",
        int(np.sum(wall_map > 0)),
        int(np.sum(text_noise > 0)),
        int(np.sum(symbol_noise > 0)),
    )
    return StructureOutput(
        structure_binary=structure_binary,
        wall_map=wall_map,
        text_noise_mask=text_noise,
        symbol_noise_mask=symbol_noise,
    )


def bridge_door_gaps(
    wall_map: np.ndarray,
    main_mask: np.ndarray | None = None,
    *,
    kernel_size: int = DOOR_BRIDGE_KERNEL,
    max_iter: int = MAX_DOOR_BRIDGE_ITER,
    floorplan_type: str | None = None,
) -> tuple[np.ndarray, int]:
    """
    局部門洞橋接：只在合理門洞寬度內做小 kernel close。
    返回 (bridged_wall_map, door_bridge_count)。
    """
    if wall_map is None or wall_map.size == 0:
        return wall_map.copy() if wall_map is not None else np.array([]), 0

    out = (wall_map > 0).astype(np.uint8) * 255
    if main_mask is not None and main_mask.size > 0:
        out = cv2.bitwise_and(out, out, mask=(main_mask > 0).astype(np.uint8))

    main_px = int(np.sum((main_mask > 0).astype(np.uint8))) if main_mask is not None and main_mask.size > 0 else 0
    wall_px_before = int(np.sum(out > 0))

    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (kernel_size, kernel_size))
    prev_sum = wall_px_before
    bridge_count = 0
    for _ in range(max_iter):
        closed = cv2.morphologyEx(out, cv2.MORPH_CLOSE, k)
        if main_mask is not None and main_mask.size > 0:
            closed = cv2.bitwise_and(closed, closed, mask=(main_mask > 0).astype(np.uint8))
        new_sum = int(np.sum(closed > 0))
        if new_sum > prev_sum:
            bridge_count += 1
            prev_sum = new_sum
            out = closed
        else:
            break

    wall_px_after = int(np.sum(out > 0))
    delta = wall_px_after - wall_px_before
    interior_shrink_ratio = (delta / main_px) if main_px > 0 else 0.0

    logger.info(
        "wall_map: bridge_door_gaps type=%s kernel=%d iter=%d door_bridge_count=%d "
        "wall_px_before=%d wall_px_after=%d delta=%d interior_shrink_vs_main=%.4f",
        floorplan_type or "default",
        kernel_size,
        max_iter,
        bridge_count,
        wall_px_before,
        wall_px_after,
        delta,
        interior_shrink_ratio,
    )
    return out, bridge_count
