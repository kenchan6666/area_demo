"""Area calculation: Shapely .area × scale² → sq ft + 坪 (Constitution §2)."""
from __future__ import annotations

import logging
from typing import List, TypedDict

from shapely.geometry import Polygon

logger = logging.getLogger(__name__)

# 1 sq ft = 0.092903 m²; 1 坪 = 3.305785 m²
SQFT_TO_PING = 0.092903 / 3.305785


class ProportionalAreaResult(TypedDict):
    area: float
    area_ratio: float
    area_sqft: float
    area_ping: float


def compute_areas(
    polygons: List[Polygon],
    room_names: List[str],
    pixels_per_ft: float,
) -> List[tuple[float, float]]:
    """
    Compute area_sqft and area_ping per polygon.
    area_pixel² * (1/pixels_per_ft)² = area_sqft
    Returns list of (area_sqft, area_ping) rounded to 2 decimals.
    """
    if pixels_per_ft <= 0:
        raise ValueError("pixels_per_ft must be positive")
    if len(polygons) != len(room_names):
        raise ValueError("polygons and room_names length mismatch")

    results: List[tuple[float, float]] = []
    scale_sq = 1.0 / (pixels_per_ft * pixels_per_ft)
    for poly in polygons:
        if poly is None or poly.is_empty:
            results.append((0.0, 0.0))
            continue
        area_px = poly.area
        area_sqft = area_px * scale_sq
        area_ping = area_sqft * SQFT_TO_PING
        results.append(
            (round(area_sqft, 2), round(area_ping, 2))
        )
    return results


def compute_proportional_area(
    polygons: list,
    total_area: float,
    unit: str = "sqft",
) -> list[ProportionalAreaResult]:
    """
    Allocate total_area to polygons by area ratio.
    Keep behavior aligned with existing production response fields.
    """
    if not polygons or total_area <= 0:
        return []
    areas_px = []
    for p in polygons:
        a = getattr(p, "area", 0.0)
        areas_px.append(float(a) if a is not None else 0.0)
    total_px = sum(areas_px)
    if total_px <= 0:
        return []
    results: list[ProportionalAreaResult] = []
    remaining = float(total_area)
    # Keep current frontend expectation: 1 sqft -> 0.3025 坪
    sqft_to_ping = 0.3025
    for i, a_px in enumerate(areas_px):
        ratio = a_px / total_px
        if i < len(areas_px) - 1:
            area_val = round(float(total_area) * ratio, 2)
            remaining -= area_val
        else:
            area_val = round(remaining, 2)
        if unit == "sqft":
            area_sqft = area_val
            area_ping = round(area_val * sqft_to_ping, 2)
        elif unit == "ping":
            area_ping = area_val
            area_sqft = round(area_val / sqft_to_ping, 2) if sqft_to_ping > 0 else 0.0
        else:
            area_sqft = area_val
            area_ping = round(area_val * sqft_to_ping, 2)
        results.append(
            ProportionalAreaResult(
                area=area_val,
                area_ratio=round(ratio, 6),
                area_sqft=round(area_sqft, 2),
                area_ping=round(area_ping, 2),
            )
        )
    return results


def compute_rooms_with_resolution(
    polygons: List[Polygon],
    room_names: List[str],
    pixels_per_ft: float,
    ocr_area_candidates: List | None = None,
    ocr_dimension_candidates: List | None = None,
    override_per_room: List[tuple[float, str] | None] | None = None,
) -> List["ResolvedArea"]:
    """
    007: 使用 value_resolver 依 Priority A→D 計算每房面積。
    Returns list of ResolvedArea for RoomSchema 擴充欄位。
    """
    from app.services.ocr.types import OcrCandidate
    from app.services.value_resolver import ResolvedArea, resolve_area

    logger.info("area_calculator: compute_rooms_with_resolution start n=%d pixels_per_ft=%.2f", len(polygons), pixels_per_ft)
    if pixels_per_ft <= 0:
        raise ValueError("pixels_per_ft must be positive")
    if len(polygons) != len(room_names):
        raise ValueError("polygons and room_names length mismatch")

    scale_sq = 1.0 / (pixels_per_ft * pixels_per_ft)
    area_list: List[OcrCandidate] = ocr_area_candidates if ocr_area_candidates is not None else []
    dim_list: List[OcrCandidate] = ocr_dimension_candidates if ocr_dimension_candidates is not None else []
    overrides = override_per_room or [None] * len(polygons)

    results: List[ResolvedArea] = []
    for i, poly in enumerate(polygons):
        if poly is None or poly.is_empty:
            ov = overrides[i] if i < len(overrides) else None
            val, u = (ov[0], ov[1]) if ov else (0.0, "sqft")
            results.append(
                ResolvedArea(
                    area_value=val,
                    area_unit=u,
                    area_sqft=val if u == "sqft" else val / SQFT_TO_PING,
                    area_ping=(val if u == "sqft" else val / SQFT_TO_PING) * SQFT_TO_PING,
                    area_source="override" if ov else "polygon",
                    area_reliable=bool(ov),
                    confidence=0.5,
                )
            )
            continue
        polygon_area_sqft = poly.area * scale_sq
        ov = overrides[i] if i < len(overrides) else None
        override_val = ov[0] if ov and ov[0] > 0 else None
        override_unit = ov[1] if ov else "sqft"
        r = resolve_area(
            poly,
            area_list,
            dim_list,
            pixels_per_ft,
            polygon_area_sqft,
            override_value=override_val,
            override_unit=override_unit,
        )
        results.append(r)
    source_counts = {}
    for r in results:
        source_counts[r.area_source] = source_counts.get(r.area_source, 0) + 1
    logger.info("area_calculator: compute_rooms_with_resolution done n=%d sources=%s", len(results), source_counts)
    return results
