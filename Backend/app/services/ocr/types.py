"""OCR 候選結構 — 007 統一輸出格式。"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Literal


OcrCandidateType = Literal["area", "dimension", "scale", "room_name"]


@dataclass
class OcrCandidate:
    """OCR 辨識結果候選。"""

    text: str
    bbox: list[float]  # [x1, y1, x2, y2]
    confidence: float  # 0–1
    type: OcrCandidateType  # area | dimension | scale | room_name

