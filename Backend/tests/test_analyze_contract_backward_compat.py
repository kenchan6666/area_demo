"""Contract compatibility: new and legacy fields can coexist."""

from __future__ import annotations

import numpy as np
from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_analyze_returns_postfix_and_legacy_meta_together(monkeypatch, valid_png_bytes: bytes) -> None:
    def _stub_pipeline(*args, **kwargs):
        _ = args, kwargs
        return {
            "context": None,
            "rooms_list": [
                {
                    "name": "Room 1",
                    "room_index": 0,
                    "area_sqft": 120.0,
                    "area_ping": 3.37,
                }
            ],
            "total_sqft": 120.0,
            "total_ping": 3.37,
            "scale_for_area": 0.0,
            "scale_missing": True,
            "total_area_input": 120.0,
            "area_source": "proportional_from_total_area",
            "polygons": [],
            "image": np.zeros((320, 320, 3), dtype=np.uint8),
            "main_rooms": [],
            "auxiliary_spaces": [],
            "open_areas": [],
            "fragment_candidates": [],
            "unresolved_areas": [],
            "ocr_detected_labels": [],
            "door_closure_meta": {"enabled": True, "strategy": "polygon_postfix_v1"},
            "postfix_polygon_meta": {"applied": True, "source": "postfix_polygon"},
            "closed_wall_mask_meta": {"applied": True, "source": "closed_wall_mask_legacy", "legacy": True},
            "closed_wall_mask": np.zeros((320, 320), dtype=np.uint8),
        }

    monkeypatch.setattr("app.routers.analyze.run_unified_pipeline_production", _stub_pipeline)
    resp = client.post(
        "/api/analyze",
        files={"file": ("ok.png", valid_png_bytes, "image/png")},
        data={"mode": "production", "total_area": "120", "unit": "sqft", "close_doors": "true"},
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert "postfix_polygon_meta" in body
    assert "closed_wall_mask_meta" in body
    assert body["postfix_polygon_meta"]["source"] == "postfix_polygon"
    assert body["closed_wall_mask_meta"]["legacy"] is True
