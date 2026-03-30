"""US1: door closing selective bridging tests."""

from __future__ import annotations

import cv2
import numpy as np

from app.services.preprocess import selective_close_door_gaps, selective_close_door_gaps_v2


def _make_simple_door_gap_case() -> tuple[np.ndarray, np.ndarray]:
    wall = np.zeros((120, 120), dtype=np.uint8)
    cv2.line(wall, (20, 60), (54, 60), 255, 2)
    cv2.line(wall, (66, 60), (100, 60), 255, 2)
    # Door symbol evidence (arc-like stroke) near the opening.
    ref = wall.copy()
    cv2.ellipse(ref, (60, 60), (7, 7), 0, 220, 320, 255, 1)
    return wall, ref


def _make_corridor_veto_case() -> np.ndarray:
    wall = np.zeros((140, 140), dtype=np.uint8)
    cv2.line(wall, (10, 30), (130, 30), 255, 2)
    cv2.line(wall, (10, 110), (130, 110), 255, 2)
    # Two vertical stubs with a gap; naive bridge would split corridor into two long narrow parts.
    cv2.line(wall, (70, 30), (70, 52), 255, 2)
    cv2.line(wall, (70, 88), (70, 110), 255, 2)
    return wall


def test_close_doors_true_bridges_door_gap_with_meta() -> None:
    wall, ref = _make_simple_door_gap_case()
    out, meta = selective_close_door_gaps(
        wall,
        close_doors=True,
        reference_binary=ref,
        max_gap_px=16,
    )
    assert meta.enabled is True
    assert meta.strategy == "selective_gap_bridging_v1"
    assert meta.candidate_count >= 1
    assert meta.bridged_count >= 1
    assert int(out[60, 60]) > 0


def test_close_doors_false_keeps_v10_like_wall_map() -> None:
    wall, ref = _make_simple_door_gap_case()
    out, meta = selective_close_door_gaps(wall, close_doors=False, reference_binary=ref)
    np.testing.assert_array_equal(out, wall)
    assert meta.enabled is False
    assert meta.candidate_count == 0
    assert meta.bridged_count == 0


def test_long_narrow_corridor_not_bridged() -> None:
    wall = _make_corridor_veto_case()
    out, meta = selective_close_door_gaps(
        wall,
        close_doors=True,
        reference_binary=wall,
        max_gap_px=40,
    )
    assert meta.candidate_count >= 1
    assert meta.bridged_count == 0
    assert (meta.rejected_corridor_count + meta.rejected_uncertain_count) >= 1
    np.testing.assert_array_equal(out, wall)


def test_close_doors_v2_runs_without_changing_api_shape() -> None:
    wall, ref = _make_simple_door_gap_case()
    out, meta = selective_close_door_gaps_v2(
        wall,
        close_doors=True,
        reference_binary=ref,
        max_gap_px=16,
    )
    assert out.shape == wall.shape
    assert meta.enabled is True
    assert meta.strategy == "selective_gap_bridging_v2"
