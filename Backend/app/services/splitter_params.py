"""A+B+C 方案：floorplan_type → splitter 參數映射。"""
from __future__ import annotations

from dataclasses import dataclass

from app.services.floorplan_classifier import (
    FLOORPLAN_TYPE_A,
    FLOORPLAN_TYPE_B,
    FLOORPLAN_TYPE_C,
    FLOORPLAN_TYPE_D,
)


@dataclass
class SplitterParams:
    """依 floorplan_type 選擇的 splitter 參數。"""
    strategy_name: str
    # 牆體預處理
    kernel_open_size: int
    kernel_close_wall_size: int
    kernel_dilate_size: int
    # 孔洞閉合
    hole_close_kernel_size: int
    # watershed
    sure_fg_thresh_default: float
    sure_fg_thresh_dominant_giant: float
    extra_split_sure_fg: float
    dominant_giant_ratio: float
    extra_split_ratio: float
    # 候選過濾
    min_room_px: int
    min_compactness: float


def get_splitter_params(floorplan_type: str) -> SplitterParams:
    """
    依圖紙類型返回不同 splitter 參數。
    Type A 厚牆閉合強：較強閉合、較保守 extra split
    Type B 文字噪聲多：較強去細線、較保守閉合
    Type C 開放式大空間：較弱切分、允許大區域保留
    """
    if floorplan_type == FLOORPLAN_TYPE_A:
        return SplitterParams(
            strategy_name="thick_wall_strong_close",
            kernel_open_size=4,
            kernel_close_wall_size=11,
            kernel_dilate_size=3,
            hole_close_kernel_size=5,
            sure_fg_thresh_default=0.32,
            sure_fg_thresh_dominant_giant=0.26,
            extra_split_sure_fg=0.22,
            dominant_giant_ratio=0.78,
            extra_split_ratio=0.72,
            min_room_px=2500,
            min_compactness=0.4,
        )
    if floorplan_type == FLOORPLAN_TYPE_B:
        return SplitterParams(
            strategy_name="text_noise_conservative",
            kernel_open_size=5,
            kernel_close_wall_size=9,
            kernel_dilate_size=2,
            hole_close_kernel_size=5,
            sure_fg_thresh_default=0.28,
            sure_fg_thresh_dominant_giant=0.22,
            extra_split_sure_fg=0.18,
            dominant_giant_ratio=0.82,
            extra_split_ratio=0.75,
            min_room_px=3000,
            min_compactness=0.42,
        )
    if floorplan_type == FLOORPLAN_TYPE_D:
        return SplitterParams(
            strategy_name="clean_labeled_label_assisted",
            kernel_open_size=3,
            kernel_close_wall_size=7,
            kernel_dilate_size=2,
            hole_close_kernel_size=4,
            sure_fg_thresh_default=0.32,
            sure_fg_thresh_dominant_giant=0.28,
            extra_split_sure_fg=0.24,
            dominant_giant_ratio=0.80,
            extra_split_ratio=0.75,
            min_room_px=1500,
            min_compactness=0.30,
        )
    if floorplan_type == FLOORPLAN_TYPE_C:
        return SplitterParams(
            strategy_name="open_space_weak_split",
            kernel_open_size=3,
            kernel_close_wall_size=7,
            kernel_dilate_size=2,
            hole_close_kernel_size=3,
            sure_fg_thresh_default=0.35,
            sure_fg_thresh_dominant_giant=0.28,
            extra_split_sure_fg=0.25,
            dominant_giant_ratio=0.85,
            extra_split_ratio=0.80,
            min_room_px=2000,
            min_compactness=0.32,
        )
    return get_splitter_params(FLOORPLAN_TYPE_B)
