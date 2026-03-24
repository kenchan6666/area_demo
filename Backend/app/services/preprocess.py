"""Preprocess: grayscale → THRESH_BINARY_INV → morphology CLOSE → medianBlur (Constitution §2).
007: preprocess_for_structure 用於牆體增強。
"""
from __future__ import annotations

import logging

import cv2
import numpy as np

logger = logging.getLogger(__name__)


def preprocess_for_structure(image: np.ndarray) -> np.ndarray:
    """
    007 房間拆分前處理：灰階 → 二值化/自適應 → morphology 牆體增強。
    用於 structure_bbox_hint 與 room_splitter 的牆體線條增強。
    """
    if image is None or image.size == 0:
        raise ValueError("Input image is empty")
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()
    _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    kernel = np.ones((7, 7), np.uint8)
    closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=2)
    logger.info("preprocess: preprocess_for_structure in=%s out=%s (gray→binary→morphology 7x7x2)", image.shape, closed.shape)
    return closed


def preprocess_for_structure_for_splitter(image: np.ndarray) -> np.ndarray:
    """
    牆體優先：專供 room_splitter 使用。強化厚牆/主牆，抑制文字、家具、細碎符號。
    流程：preprocess_for_structure → 4x4 open 去細線 → 門洞閉合（close 牆體）→ 膨脹加厚牆體。
    """
    return preprocess_for_structure_for_splitter_by_type(image, floorplan_type=None)


def preprocess_for_structure_for_splitter_by_type(
    image: np.ndarray,
    floorplan_type: str | None = None,
    *,
    kernel_open: int | None = None,
    kernel_close_wall: int | None = None,
    kernel_dilate: int | None = None,
    text_suppression: bool = True,
) -> np.ndarray:
    """
    依 floorplan_type 選擇不同牆體預處理參數。
    抑制文字干擾：小連通域過濾、細線抑制；門洞閉合強度依 type 調整。
    Type A: 強閉合 11x11
    Type B: 強去細線 5x5 open
    Type C: 弱閉合 9x9（適度增強門洞橋接）
    """
    if image is None or image.size == 0:
        raise ValueError("Input image is empty")
    base = preprocess_for_structure(image)
    # 文字/柜體/符號抑制：過濾小連通域、疑似文字形狀、小矩形符號
    if text_suppression:
        num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(base, connectivity=8)
        h, w = base.shape[:2]
        min_cc_area = max(250, int(h * w * 0.0005))  # 提高閾值，過濾更多小塊
        out = np.zeros_like(base)
        n_filtered_small = 0
        n_filtered_text = 0
        n_filtered_rect = 0
        for i in range(1, num_labels):
            area = stats[i, cv2.CC_STAT_AREA]
            if area < min_cc_area:
                n_filtered_small += 1
                continue
            bw = stats[i, cv2.CC_STAT_WIDTH]
            bh = stats[i, cv2.CC_STAT_HEIGHT]
            bbox_area = max(1, bw * bh)
            compactness = area / bbox_area
            aspect = max(bw, bh) / max(1, min(bw, bh))
            # 疑似文字：過扁或過長且較小（字符、尺寸標註）
            if area < 800 and (aspect > 8 or aspect < 0.12):
                n_filtered_text += 1
                continue
            # 柜體/設備小矩形：小面積、高緊湊度、小 bbox（常為方塊符號）
            if area < 600 and compactness > 0.75 and bbox_area < 900:
                n_filtered_rect += 1
                continue
            out[labels == i] = 255
        base = out
        kept = num_labels - 1 - n_filtered_small - n_filtered_text - n_filtered_rect
        logger.info(
            "preprocess: text_suppression min_cc=%d filtered_small=%d text_shape=%d rect=%d kept=%d",
            min_cc_area, n_filtered_small, n_filtered_text, n_filtered_rect, kept,
        )
    if kernel_open is not None and kernel_close_wall is not None and kernel_dilate is not None:
        ko, kc, kd = kernel_open, kernel_close_wall, kernel_dilate
    elif floorplan_type == "thick_walls_clear_closed":
        ko, kc, kd = 4, 11, 3
    elif floorplan_type == "text_noise_fine_lines":
        ko, kc, kd = 5, 9, 2
    elif floorplan_type == "open_large_space_weak_closed":
        ko, kc, kd = 3, 9, 2  # 適度增強門洞橋接：7→9
    else:
        ko, kc, kd = 4, 9, 3
    kernel_open_k = np.ones((ko, ko), np.uint8)
    opened = cv2.morphologyEx(base, cv2.MORPH_OPEN, kernel_open_k)
    kernel_close_k = np.ones((kc, kc), np.uint8)
    walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close_k)
    kernel_dilate_k = np.ones((kd, kd), np.uint8)
    walls_thick = cv2.dilate(walls_closed, kernel_dilate_k, iterations=1)
    logger.info(
        "preprocess: preprocess_for_structure_for_splitter_by_type type=%s door_closing_strength=%d text_suppression=%s (%dx%d open + %dx%d wall-close)",
        floorplan_type or "default", kc, text_suppression, ko, ko, kc, kc,
    )
    return walls_thick


def get_door_closing_strength_for_type(floorplan_type: str | None) -> int:
    """
    依 floorplan_type 返回門洞閉合 kernel 尺寸，供日誌輸出。
    與 preprocess_for_structure_for_splitter_by_type 內邏輯一致。
    """
    if floorplan_type == "thick_walls_clear_closed":
        return 11
    if floorplan_type == "text_noise_fine_lines":
        return 9
    if floorplan_type == "open_large_space_weak_closed":
        return 9
    return 9


def filter_structure_for_room_splitter(structure_binary: np.ndarray) -> np.ndarray:
    """
    牆體優先：對結構二值圖做 morphological opening，移除細線。
    保留以兼容舊調用；新邏輯請用 preprocess_for_structure_for_splitter。
    """
    if structure_binary is None or structure_binary.size == 0:
        return structure_binary
    kernel_open = np.ones((4, 4), np.uint8)
    opened = cv2.morphologyEx(structure_binary, cv2.MORPH_OPEN, kernel_open)
    return opened


def preprocess(image: np.ndarray) -> np.ndarray:
    """
    平衡版：kernel 7x7 + iterations=2，既關窗戶又不讓大房間過度合併。
    """
    if image is None or image.size == 0:
        raise ValueError("Input image is empty")
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()
    _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    # 【關鍵調整】從 9x9 iter=3 改回 7x7 iter=2（窗戶關閉但不讓大房間連成一片）
    kernel = np.ones((7, 7), np.uint8)
    closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=2)

    blurred = cv2.medianBlur(closed, 5)
    logger.info("preprocess: preprocess in=%s out=%s (gray→binary→morphology→medianBlur)", image.shape, blurred.shape)
    return blurred
