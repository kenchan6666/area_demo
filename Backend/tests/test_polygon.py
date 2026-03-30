"""Pytest benchmarks for polygon service (§8)."""

import numpy as np
import pytest
from shapely.geometry import Polygon

from app.services.polygon import masks_to_polygons


def test_masks_to_polygons_empty_input() -> None:
    """Empty masks list returns empty polygons."""
    assert masks_to_polygons([]) == []


def test_masks_to_polygons_rejects_none() -> None:
    """None masks raises ValueError."""
    with pytest.raises(ValueError, match="masks is None"):
        masks_to_polygons(None)  # type: ignore


def test_masks_to_polygons_single_rect() -> None:
    """Single rectangular mask yields one polygon."""
    mask = np.zeros((100, 100), dtype=np.uint8)
    mask[20:80, 20:80] = 255
    polys = masks_to_polygons([mask])
    assert len(polys) == 1
    assert isinstance(polys[0], Polygon)
    assert polys[0].is_valid
    assert polys[0].area > 0


def test_masks_to_polygons_output_format() -> None:
    """Output polygons have exterior coords suitable for JSON."""
    mask = np.zeros((50, 50), dtype=np.uint8)
    mask[10:40, 10:40] = 255
    polys = masks_to_polygons([mask], epsilon=2.0)
    assert len(polys) == 1
    ext = list(polys[0].exterior.coords)
    assert len(ext) >= 3
    for x, y in ext:
        assert isinstance(x, (int, float))
        assert isinstance(y, (int, float))


def test_masks_to_polygons_filters_small() -> None:
    """Tiny masks are filtered out."""
    mask = np.zeros((30, 30), dtype=np.uint8)
    mask[14:16, 14:16] = 255  # 4 pixels
    polys = masks_to_polygons([mask])
    assert len(polys) == 0
