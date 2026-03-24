"""輕量規則型 floor plan 分類 — A+B+C 方案之 C。
依據結構圖特徵分類：Type A 厚牆/閉合強、Type B 文字多/噪聲多、Type C 開放式/大空間。
"""
from __future__ import annotations

import logging
from dataclasses import dataclass, field

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# Type A: 厚牆/輪廓清晰/閉合強
# Type B: 文字多/細線多/噪聲多
# Type C: 開放式空間/大空間明顯/閉合弱
# Type D: 去水印、牆體清楚、房間名明顯，適合 label-centered seeds
FLOORPLAN_TYPE_A = "thick_walls_clear_closed"
FLOORPLAN_TYPE_B = "text_noise_fine_lines"
FLOORPLAN_TYPE_C = "open_large_space_weak_closed"
FLOORPLAN_TYPE_D = "clean_labeled_floorplan"


@dataclass
class FloorplanClassification:
    """分類結果。"""
    floorplan_type: str
    classifier_features: dict = field(default_factory=dict)
    classifier_reason: str = ""


def classify_floorplan_type(
    structure_binary: np.ndarray,
    image: np.ndarray | None = None,
) -> FloorplanClassification:
    """
    輕量規則型分類。依據：
    - 黑白像素比例（結構密度）
    - 連通域數量
    - 平均線寬（骨架化後）
    - 邊界貼邊比例（外圍虛線近似）
    """
    logger.info("floorplan_classifier: classify_floorplan_type start")
    if structure_binary is None or structure_binary.size == 0:
        logger.info("floorplan_classifier: empty input, return type=%s", FLOORPLAN_TYPE_B)
        return FloorplanClassification(
            floorplan_type=FLOORPLAN_TYPE_B,
            classifier_features={},
            classifier_reason="empty_input",
        )
    h, w = structure_binary.shape[:2]
    if len(structure_binary.shape) > 2:
        gray = cv2.cvtColor(structure_binary, cv2.COLOR_BGR2GRAY)
    else:
        gray = structure_binary
    if gray.dtype != np.uint8:
        gray = (gray > 0).astype(np.uint8) * 255

    image_area = h * w
    white_ratio = np.sum(gray > 0) / image_area if image_area > 0 else 0
    num_labels, _, stats, _ = cv2.connectedComponentsWithStats(gray, connectivity=8)
    num_cc = num_labels - 1

    # 骨架化近似線寬：膨脹後面積比
    kernel_small = np.ones((2, 2), np.uint8)
    dilated = cv2.dilate(gray, kernel_small)
    dilated_area = np.sum(dilated > 0)
    line_thickness_approx = dilated_area / max(1, np.sum(gray > 0)) if np.sum(gray > 0) > 0 else 1.0

    # 邊界貼邊：外圍 5% 區域內的白像素占比
    margin = max(1, int(0.05 * min(h, w)))
    border_mask = np.zeros_like(gray)
    border_mask[:margin, :] = 1
    border_mask[-margin:, :] = 1
    border_mask[:, :margin] = 1
    border_mask[:, -margin:] = 1
    border_white = np.sum((gray > 0) & (border_mask > 0))
    border_total = np.sum(border_mask > 0)
    border_ratio = border_white / max(1, border_total)

    features = {
        "white_ratio": round(white_ratio, 4),
        "num_connected_components": num_cc,
        "line_thickness_approx": round(line_thickness_approx, 3),
        "border_white_ratio": round(border_ratio, 4),
    }

    # 規則判決
    # 優先檢測 clean_labeled_floorplan：牆體清楚、結構規整、噪聲少
    if (
        0.10 <= white_ratio <= 0.45
        and 1 <= num_cc <= 80
        and line_thickness_approx >= 1.0
        and border_ratio < 0.08
    ):
        t = FLOORPLAN_TYPE_D
        reason = "clean_labeled_clear_walls_regular_structure"
    elif white_ratio > 0.25 and num_cc < 50:
        # 結構密度高、連通域少 → 可能厚牆/閉合強
        if line_thickness_approx > 1.3:
            t = FLOORPLAN_TYPE_A
            reason = "high_density_low_cc_thick_lines"
        else:
            t = FLOORPLAN_TYPE_B
            reason = "high_density_but_thin_lines"
    elif num_cc > 150 or white_ratio < 0.08:
        # 連通域極多或結構極稀疏 → 文字/噪聲多 或 開放式
        if white_ratio < 0.08:
            t = FLOORPLAN_TYPE_C
            reason = "very_sparse_open_space"
        else:
            t = FLOORPLAN_TYPE_B
            reason = "many_cc_text_noise"
    elif white_ratio < 0.15 and num_cc < 80:
        t = FLOORPLAN_TYPE_C
        reason = "sparse_moderate_cc_open_large"
    else:
        t = FLOORPLAN_TYPE_B
        reason = "default_text_noise"

    logger.info(
        "floorplan_classifier: classify_floorplan_type done type=%s reason=%s features=%s shape=%dx%d",
        t, reason, features, h, w,
    )
    return FloorplanClassification(
        floorplan_type=t,
        classifier_features=features,
        classifier_reason=reason,
    )
