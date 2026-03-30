"""007: 面積優先級決策 — ocr_area → ocr_dimension → polygon → override."""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import List

from shapely.geometry import Point, Polygon

from app.services.area_calculator import SQFT_TO_PING
from app.services.ocr.types import OcrCandidate


@dataclass
class ResolvedArea:
    """單房面積決策結果。"""

    area_value: float  # 數值
    area_unit: str  # sqft | ping | m2
    area_sqft: float  # 換算為 sqft（供 RoomSchema）
    area_ping: float  # 換算為 坪
    area_source: str  # ocr_area | ocr_dimension | polygon | override
    area_reliable: bool
    confidence: float  # 0–1


def _bbox_center(bbox: list[float]) -> tuple[float, float]:
    """[x1,y1,x2,y2] -> (cx, cy)."""
    if len(bbox) < 4:
        return (0.0, 0.0)
    return ((bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2)


def _parse_area_text(text: str) -> tuple[float, str] | None:
    """解析面積標註，回傳 (value, unit)。unit: sqft|ping|m2。"""
    if not text or not text.strip():
        return None
    t = text.strip().lower()
    # 坪
    m = re.search(r"(\d+\.?\d*)\s*坪", t)
    if m:
        try:
            return (float(m.group(1)), "ping")
        except ValueError:
            pass
    # m² / m2
    m = re.search(r"(\d+\.?\d*)\s*m2|\d+\.?\d*\s*m\s*²", t, re.I)
    if m:
        try:
            return (float(re.search(r"(\d+\.?\d*)", t).group(1)), "m2")
        except (ValueError, AttributeError):
            pass
    # sqft / sq ft / sf
    m = re.search(r"(\d+\.?\d*)\s*(?:sqft|sq\s*ft|sf)", t)
    if m:
        try:
            return (float(m.group(1)), "sqft")
        except ValueError:
            pass
    # 純數字（預設 sqft）
    m = re.search(r"(\d+\.?\d*)", t)
    if m and any(u in t for u in ("sqft", "sq", "sf", "坪", "m2", "m²")):
        try:
            val = float(m.group(1))
            if "坪" in t:
                return (val, "ping")
            if "m" in t:
                return (val, "m2")
            return (val, "sqft")
        except ValueError:
            pass
    return None


def _parse_dimension_text(text: str) -> tuple[float, float] | None:
    """解析長寬如 10' x 12'，回傳 (w_ft, h_ft)。"""
    if not text or not text.strip():
        return None
    t = text.strip().lower()
    # 10 x 12, 10' x 12', 10'-0" x 12'-0"
    m = re.search(r"(\d+\.?\d*)\s*[x×]\s*(\d+\.?\d*)", t, re.I)
    if m:
        try:
            a, b = float(m.group(1)), float(m.group(2))
            if a > 0 and b > 0:
                return (a, b)
        except ValueError:
            pass
    return None


def _to_sqft(value: float, unit: str) -> float:
    """將 value 從 unit 換算為 sqft。"""
    if unit == "sqft":
        return value
    if unit == "ping":
        return value / SQFT_TO_PING  # 1 坪 = SQFT_TO_PING 逆
    if unit == "m2":
        return value / 0.092903  # 1 sqft = 0.092903 m²
    return value


def _validate_ocr_position(candidate: OcrCandidate, polygon: Polygon, max_dist_ratio: float = 0.15) -> bool:
    """OCR 候選是否在 polygon 合理範圍內。"""
    cx, cy = _bbox_center(candidate.bbox)
    pt = Point(cx, cy)
    if polygon.contains(pt) or polygon.boundary.distance(pt) < 1e-6:
        return True
    diag = (polygon.bounds[2] - polygon.bounds[0]) ** 2 + (polygon.bounds[3] - polygon.bounds[1]) ** 2
    diag = diag ** 0.5
    dist = polygon.centroid.distance(pt)
    return dist < max_dist_ratio * max(diag, 1.0)


def resolve_area(
    polygon: Polygon,
    ocr_area_candidates: List[OcrCandidate],
    ocr_dimension_candidates: List[OcrCandidate],
    pixels_per_ft: float,
    polygon_area_sqft: float,
    override_value: float | None = None,
    override_unit: str = "sqft",
) -> ResolvedArea:
    """
    依 Priority A→D 決策單房面積。
    A: ocr_area, B: ocr_dimension, C: polygon, D: override
    """
    if polygon is None or polygon.is_empty or not polygon.is_valid:
        a = override_value if override_value is not None and override_value > 0 else 0.0
        u = override_unit if override_value else "sqft"
        sqft = _to_sqft(a, u)
        return ResolvedArea(
            area_value=a,
            area_unit=u,
            area_sqft=sqft,
            area_ping=sqft * SQFT_TO_PING,
            area_source="override" if override_value else "polygon",
            area_reliable=bool(override_value),
            confidence=0.5,
        )

    # D: override
    if override_value is not None and override_value > 0:
        sqft = _to_sqft(override_value, override_unit)
        return ResolvedArea(
            area_value=override_value,
            area_unit=override_unit,
            area_sqft=sqft,
            area_ping=sqft * SQFT_TO_PING,
            area_source="override",
            area_reliable=True,
            confidence=0.9,
        )

    # A: ocr_area
    best_area: tuple[float, str, float] | None = None
    best_dist = float("inf")
    centroid = polygon.centroid
    for c in ocr_area_candidates:
        if c.type != "area":
            continue
        parsed = _parse_area_text(c.text)
        if parsed is None:
            continue
        if not _validate_ocr_position(c, polygon):
            continue
        cx, cy = _bbox_center(c.bbox)
        d = centroid.distance(Point(cx, cy))
        if d < best_dist:
            best_dist = d
            best_area = (parsed[0], parsed[1], c.confidence)
    if best_area is not None:
        val, u = best_area[0], best_area[1]
        sqft = _to_sqft(val, u)
        return ResolvedArea(
            area_value=val,
            area_unit=u,
            area_sqft=sqft,
            area_ping=sqft * SQFT_TO_PING,
            area_source="ocr_area",
            area_reliable=True,
            confidence=round(best_area[2], 2),
        )

    # B: ocr_dimension
    best_dim: tuple[float, float, float] | None = None
    best_dist = float("inf")
    for c in ocr_dimension_candidates:
        if c.type != "dimension":
            continue
        parsed = _parse_dimension_text(c.text)
        if parsed is None:
            continue
        if not _validate_ocr_position(c, polygon):
            continue
        cx, cy = _bbox_center(c.bbox)
        d = centroid.distance(Point(cx, cy))
        if d < best_dist:
            best_dist = d
            best_dim = (parsed[0], parsed[1], c.confidence)
    if best_dim is not None:
        w, h = best_dim[0], best_dim[1]
        area_sqft = w * h
        return ResolvedArea(
            area_value=area_sqft,
            area_unit="sqft",
            area_sqft=area_sqft,
            area_ping=area_sqft * SQFT_TO_PING,
            area_source="ocr_dimension",
            area_reliable=True,
            confidence=round(best_dim[2], 2),
        )

    # C: polygon - 不允許 polygon 估算 default reliable=true；confidence 依來源質量
    return ResolvedArea(
        area_value=round(polygon_area_sqft, 2),
        area_unit="sqft",
        area_sqft=round(polygon_area_sqft, 2),
        area_ping=round(polygon_area_sqft * SQFT_TO_PING, 2),
        area_source="polygon",
        area_reliable=False,  # 需 caller 依 scale 是否可信決定
        confidence=0.6,  # polygon 估算不 default 0.8
    )
