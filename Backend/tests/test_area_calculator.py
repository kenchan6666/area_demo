"""Pytest benchmarks for area_calculator service (§8)."""

import pytest
from shapely.geometry import Polygon

from app.services.area_calculator import SQFT_TO_PING, compute_areas


def test_compute_areas_rejects_invalid_scale() -> None:
    """pixels_per_ft <= 0 should raise ValueError."""
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    with pytest.raises(ValueError, match="positive"):
        compute_areas([poly], ["Room 1"], 0.0)
    with pytest.raises(ValueError, match="positive"):
        compute_areas([poly], ["Room 1"], -1.0)


def test_compute_areas_rejects_length_mismatch() -> None:
    """polygons and room_names length mismatch should raise."""
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    with pytest.raises(ValueError, match="mismatch"):
        compute_areas([poly], ["Room 1", "Room 2"], 10.0)


def test_compute_areas_square_100px_at_10px_per_ft() -> None:
    """100 px² at 10 px/ft = 1 sq ft."""
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    results = compute_areas([poly], ["Room 1"], 10.0)
    assert len(results) == 1
    sqft, ping = results[0]
    assert abs(sqft - 1.0) < 0.01
    assert abs(ping - 1.0 * SQFT_TO_PING) < 0.01


def test_compute_areas_rounding_two_decimals() -> None:
    """Output should be rounded to 2 decimal places."""
    poly = Polygon([(0, 0), (7, 0), (7, 7), (0, 7)])  # 49 px², scale 10 -> 0.49 sqft
    results = compute_areas([poly], ["Room 1"], 10.0)
    sqft, ping = results[0]
    assert len(str(sqft).split(".")[-1]) <= 2
    assert len(str(ping).split(".")[-1]) <= 2


def test_compute_areas_empty_polygon_returns_zero() -> None:
    """Empty polygon should return (0.0, 0.0)."""
    from shapely.geometry import Polygon as ShapelyPolygon

    empty = ShapelyPolygon()
    results = compute_areas([empty], ["Room 1"], 10.0)
    assert results[0] == (0.0, 0.0)
