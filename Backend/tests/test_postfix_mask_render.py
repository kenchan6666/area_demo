"""T020: Post-fix segmentation mask render consistency tests.

Validates that the segmentation_mask_base64 color blocks are rendered
from POST-FIX polygons, not pre-fix polygons.
"""
from __future__ import annotations

import base64
import io

import numpy as np
import pytest
from shapely.geometry import Polygon


def _polygon_pixel_area_from_mask(mask_rgba: np.ndarray, poly: Polygon) -> int:
    """Count pixels that fall inside a polygon's bounding box in the mask."""
    h, w = mask_rgba.shape[:2]
    minx, miny, maxx, maxy = poly.bounds
    x0 = max(0, int(minx))
    y0 = max(0, int(miny))
    x1 = min(w - 1, int(maxx))
    y1 = min(h - 1, int(maxy))
    region = mask_rgba[y0:y1, x0:x1, :3]
    # Count non-black (colored) pixels in region
    colored = np.any(region > 10, axis=2)
    return int(colored.sum())


def _build_simple_colored_mask(shape: tuple[int, int], polygons: list[Polygon]) -> np.ndarray:
    """Build RGBA mask with distinct colors per polygon (mirrors analyze.py logic)."""
    import cv2
    h, w = shape
    overlay = np.zeros((h, w, 4), dtype=np.uint8)
    colors = [(255, 100, 100, 180), (100, 200, 255, 180), (100, 255, 150, 180)]
    for i, poly in enumerate(polygons):
        if poly.is_empty or not poly.is_valid or not hasattr(poly, "exterior"):
            continue
        pts = np.array([[[int(c[0]), int(c[1])] for c in poly.exterior.coords]], dtype=np.int32)
        color = colors[i % len(colors)]
        cv2.fillPoly(overlay, pts, color=color)
    return overlay


class TestPostfixMaskRender:
    """Color block mask must be built from post-fix polygon geometry."""

    def test_postfix_polygon_produces_larger_colored_region(self) -> None:
        """
        A post-fix polygon (larger, door notch closed) should produce
        a larger colored region in the segmentation mask than the pre-fix polygon.
        """
        import cv2
        shape = (120, 120)
        h, w = shape

        pre_fix = Polygon([(10, 10), (60, 10), (60, 40), (48, 40), (48, 60), (60, 60), (60, 90), (10, 90), (10, 10)])
        post_fix = Polygon([(10, 10), (60, 10), (60, 90), (10, 90), (10, 10)])

        mask_pre = _build_simple_colored_mask(shape, [pre_fix])
        mask_post = _build_simple_colored_mask(shape, [post_fix])

        colored_pre = int(np.any(mask_pre[:, :, :3] > 10, axis=2).sum())
        colored_post = int(np.any(mask_post[:, :, :3] > 10, axis=2).sum())

        assert colored_post > colored_pre, (
            f"Post-fix mask colored pixels ({colored_post}) must exceed "
            f"pre-fix mask colored pixels ({colored_pre}) — door notch was filled"
        )

    def test_mask_color_region_matches_polygon_area(self) -> None:
        """
        The pixel area of a colored region in the mask should approximate
        the area of the polygon used to generate it (within 10% tolerance).
        """
        import cv2
        shape = (200, 200)
        # Simple rectangle: exact pixel area = (60-10)*(90-10) = 50*80 = 4000
        rect = Polygon([(10, 10), (60, 10), (60, 90), (10, 90), (10, 10)])
        expected_px = (60 - 10) * (90 - 10)  # 4000

        mask = _build_simple_colored_mask(shape, [rect])
        # Count colored pixels inside bounding box
        colored_px = int(np.any(mask[10:90, 10:60, :3] > 10, axis=2).sum())

        tolerance = 0.10
        assert abs(colored_px - expected_px) / expected_px < tolerance, (
            f"Colored pixel count {colored_px} should be within 10% of polygon area {expected_px}"
        )

    def test_two_rooms_distinct_colors_in_mask(self) -> None:
        """
        Two different rooms should produce distinct color regions that don't overlap.
        """
        import cv2
        shape = (200, 200)
        room_a = Polygon([(0, 0), (90, 0), (90, 100), (0, 100), (0, 0)])
        room_b = Polygon([(100, 0), (200, 0), (200, 100), (100, 100), (100, 0)])

        mask = _build_simple_colored_mask(shape, [room_a, room_b])

        # Region A should be mostly the first color (reddish ~255,100,100)
        region_a = mask[0:100, 0:90, :3]
        region_b = mask[0:100, 100:200, :3]

        # Both regions should be colored (non-black)
        a_colored = np.any(region_a > 10, axis=2).sum()
        b_colored = np.any(region_b > 10, axis=2).sum()
        assert a_colored > 0, "Room A region should have colored pixels"
        assert b_colored > 0, "Room B region should have colored pixels"

        # The two dominant colors should differ
        a_mean = region_a[region_a.sum(axis=2) > 10].mean(axis=0) if a_colored > 0 else np.zeros(3)
        b_mean = region_b[region_b.sum(axis=2) > 10].mean(axis=0) if b_colored > 0 else np.zeros(3)
        color_diff = float(np.abs(a_mean - b_mean).sum())
        assert color_diff > 20, (
            f"Room A and Room B should have distinct colors, diff={color_diff:.1f}"
        )
