"""US1: polygon post-fix door closure tests."""

from __future__ import annotations

import numpy as np
from shapely.geometry import MultiPolygon, Polygon
from fastapi.testclient import TestClient

from app.services.pipeline.utils import apply_polygon_postfix_for_doors
from app.main import app


client = TestClient(app)


def _door_notch_polygon() -> Polygon:
    # Rectangle with a doorway-like inward notch on the right side.
    return Polygon(
        [
            (10, 10),
            (90, 10),
            (90, 40),
            (78, 40),
            (78, 62),
            (90, 62),
            (90, 90),
            (10, 90),
            (10, 10),
        ]
    )


def test_polygon_postfix_repairs_door_notch_and_sets_meta() -> None:
    src = _door_notch_polygon()
    out, meta = apply_polygon_postfix_for_doors(
        [src],
        (120, 120),
        close_doors=True,
        floorplan_type="open_large_space_weak_closed",
    )
    assert meta["strategy"] == "polygon_postfix_v1"
    assert meta["total_polygons"] == 1
    assert meta["changed_polygons"] >= 1
    assert meta["applied"] is True
    assert out[0].area > src.area


def test_polygon_postfix_close_doors_false_keeps_geometry() -> None:
    src = _door_notch_polygon()
    out, meta = apply_polygon_postfix_for_doors([src], (120, 120), close_doors=False)
    assert out[0].equals(src)
    assert meta["applied"] is False
    assert meta["changed_polygons"] == 0


def test_polygon_postfix_long_corridor_not_over_repaired() -> None:
    # Long narrow corridor should not be aggressively reshaped.
    corridor = Polygon(
        [
            (10, 40),
            (180, 40),
            (180, 56),
            (10, 56),
            (10, 40),
        ]
    )
    out, meta = apply_polygon_postfix_for_doors([corridor], (220, 120), close_doors=True)
    assert out[0].area == corridor.area
    assert meta["changed_polygons"] == 0


def test_polygon_postfix_uses_door_boxes_to_flatten_wall_notch() -> None:
    src = _door_notch_polygon()
    # Door box overlaps notch/boundary area on right wall.
    door_boxes = [(74, 38, 92, 64)]
    out, meta = apply_polygon_postfix_for_doors(
        [src],
        (120, 120),
        close_doors=True,
        door_boxes_xyxy=door_boxes,
    )
    assert out[0].area > src.area
    assert meta["door_candidates"] == 1
    assert meta["door_guided_patches"] >= 1


def test_polygon_postfix_handles_multipolygon_without_crash() -> None:
    part1 = Polygon([(10, 10), (40, 10), (40, 40), (10, 40), (10, 10)])
    part2 = Polygon([(50, 50), (80, 50), (80, 80), (50, 80), (50, 50)])
    multi = MultiPolygon([part1, part2])
    out, meta = apply_polygon_postfix_for_doors([multi], (120, 120), close_doors=True)
    assert len(out) == 1
    assert out[0] is not None
    assert meta["total_polygons"] == 1


def test_close_doors_response_contains_postfix_meta(monkeypatch, valid_png_bytes: bytes) -> None:
    def _stub_pipeline(*args, **kwargs):
        _ = args, kwargs
        return {
            "context": None,
            "rooms_list": [
                {
                    "name": "Room 1",
                    "room_index": 0,
                    "area_sqft": 100.0,
                    "area_ping": 2.81,
                }
            ],
            "total_sqft": 100.0,
            "total_ping": 2.81,
            "scale_for_area": 0.0,
            "scale_missing": True,
            "total_area_input": 100.0,
            "area_source": "proportional_from_total_area",
            "polygons": [],
            "image": np.zeros((320, 320, 3), dtype=np.uint8),
            "main_rooms": [],
            "auxiliary_spaces": [],
            "open_areas": [],
            "fragment_candidates": [],
            "unresolved_areas": [],
            "ocr_detected_labels": [],
            "door_closure_meta": {
                "enabled": True,
                "strategy": "polygon_postfix_v1",
            },
            "postfix_polygon_meta": {
                "applied": True,
                "strategy": "polygon_postfix_v1",
                "source": "postfix_polygon",
                "ocr_remap_applied": True,
            },
            "closed_wall_mask_meta": {
                "applied": True,
                "source": "closed_wall_mask_legacy",
                "legacy": True,
            },
            "closed_wall_mask": np.zeros((320, 320), dtype=np.uint8),
        }

    monkeypatch.setattr("app.routers.analyze.run_unified_pipeline_production", _stub_pipeline)
    resp = client.post(
        "/api/analyze",
        files={"file": ("ok.png", valid_png_bytes, "image/png")},
        data={"mode": "production", "total_area": "100", "unit": "sqft", "close_doors": "true"},
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["door_closure_meta"]["strategy"] == "polygon_postfix_v1"
    assert data["postfix_polygon_meta"]["applied"] is True
