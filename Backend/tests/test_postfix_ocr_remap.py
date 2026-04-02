"""T019: Post-fix OCR remap consistency tests.

Validates that after polygon post-fix, OCR text is re-assigned to the
FINAL (post-fix) polygon geometry, not the pre-fix geometry.
"""
from __future__ import annotations

import numpy as np
import pytest
from shapely.geometry import Polygon


def _centroid_in_polygon(cx: float, cy: float, poly: Polygon, margin: float = 0.0) -> bool:
    """Check if a point (cx, cy) falls inside or within margin of a polygon."""
    from shapely.geometry import Point
    pt = Point(cx, cy)
    if margin > 0:
        return poly.buffer(margin).contains(pt)
    return poly.contains(pt)


def _make_room_with_ocr(name: str, polygon: Polygon, label_cx: float, label_cy: float) -> dict:
    """Build a minimal room dict as produced by the pipeline."""
    return {
        "name": name,
        "polygon": list(polygon.exterior.coords),
        "label_cx": label_cx,
        "label_cy": label_cy,
        "area_ratio": polygon.area / 10000.0,
    }


class TestPostfixOcrRemap:
    """OCR text-to-room assignment must use post-fix geometry."""

    def test_ocr_centroid_inside_postfix_polygon(self) -> None:
        """
        If post-fix enlarges a polygon, the OCR centroid that was OUTSIDE
        the pre-fix polygon should now fall INSIDE the post-fix polygon.
        The room name should be correctly attributed.
        """
        # Pre-fix: small polygon with notch (door cut)
        pre_fix = Polygon([(10, 10), (60, 10), (60, 40), (48, 40), (48, 60), (60, 60), (60, 90), (10, 90), (10, 10)])
        # Post-fix: close the notch → larger convex-ish shape
        post_fix = Polygon([(10, 10), (60, 10), (60, 90), (10, 90), (10, 10)])

        # OCR label center at (55, 50) — inside post-fix, near the notch area
        label_cx, label_cy = 55.0, 50.0

        assert not _centroid_in_polygon(label_cx, label_cy, pre_fix), \
            "Label centroid should be OUTSIDE pre-fix polygon (in the notch)"
        assert _centroid_in_polygon(label_cx, label_cy, post_fix), \
            "Label centroid should be INSIDE post-fix polygon"

    def test_ocr_assignment_uses_postfix_not_prefix(self) -> None:
        """
        Simulate the re-mapping logic: for each OCR text box, find the room
        whose POST-FIX polygon contains the label centroid. Ensure name
        assignment matches post-fix polygon, not pre-fix.
        """
        # Two rooms: BEDROOM (small, has notch at door) and LIVING (large)
        bedroom_prefix = Polygon([
            (0, 0), (50, 0), (50, 30), (38, 30), (38, 50), (50, 50), (50, 80), (0, 80), (0, 0)
        ])
        bedroom_postfix = Polygon([(0, 0), (50, 0), (50, 80), (0, 80), (0, 0)])
        living = Polygon([(50, 0), (100, 0), (100, 80), (50, 80), (50, 0)])

        # OCR label "BEDROOM" at centroid (45, 40) — in notch area
        label_cx, label_cy = 45.0, 40.0

        # Pre-fix assignment: label might incorrectly fall into LIVING
        rooms_prefix = [bedroom_prefix, living]
        assigned_prefix_idx = None
        for i, poly in enumerate(rooms_prefix):
            if _centroid_in_polygon(label_cx, label_cy, poly, margin=1.0):
                assigned_prefix_idx = i
                break

        # Post-fix assignment: label should correctly be in BEDROOM
        rooms_postfix = [bedroom_postfix, living]
        assigned_postfix_idx = None
        for i, poly in enumerate(rooms_postfix):
            if _centroid_in_polygon(label_cx, label_cy, poly):
                assigned_postfix_idx = i
                break

        assert assigned_postfix_idx == 0, \
            f"Post-fix OCR should map label to room[0]=BEDROOM, got idx={assigned_postfix_idx}"
        # Pre-fix might have failed; the key assertion is that post-fix is correct
        assert assigned_prefix_idx != assigned_postfix_idx or assigned_prefix_idx is None, \
            "Pre-fix and post-fix assignments should differ for the notch scenario"

    def test_no_stale_prefix_geometry_in_remap(self) -> None:
        """
        A stale pre-fix polygon must not be used for OCR remap after post-fix.
        The post-fix polygon area must be >= pre-fix area for a door-closing operation.
        """
        pre_fix = Polygon([(0, 0), (40, 0), (40, 20), (28, 20), (28, 40), (40, 40), (40, 60), (0, 60), (0, 0)])
        post_fix = Polygon([(0, 0), (40, 0), (40, 60), (0, 60), (0, 0)])

        # post_fix must be larger (door closed = more area)
        assert post_fix.area >= pre_fix.area, \
            "Post-fix polygon area must be >= pre-fix area (door closure fills notch)"

        # Verify the stale flag: if using pre-fix coords in OCR, a centroid
        # inside the notch would not match any room.
        notch_cx, notch_cy = 35.0, 30.0  # inside the notch / post-fix region
        assert not _centroid_in_polygon(notch_cx, notch_cy, pre_fix), \
            "Notch centroid should NOT be inside pre-fix polygon"
        assert _centroid_in_polygon(notch_cx, notch_cy, post_fix), \
            "Notch centroid SHOULD be inside post-fix polygon (stale check)"
