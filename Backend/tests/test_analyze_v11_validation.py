"""Validation tests for v1.1 required total_area + unit."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_production_requires_total_area(valid_png_bytes: bytes) -> None:
    resp = client.post(
        "/api/analyze",
        files={"file": ("ok.png", valid_png_bytes, "image/png")},
        data={"mode": "production", "unit": "sqft"},
    )
    assert resp.status_code == 422
    assert "total_area" in str(resp.json())


def test_production_rejects_non_positive_total_area(valid_png_bytes: bytes) -> None:
    resp = client.post(
        "/api/analyze",
        files={"file": ("ok.png", valid_png_bytes, "image/png")},
        data={"mode": "production", "total_area": "0", "unit": "sqft"},
    )
    assert resp.status_code == 422
    assert "total_area" in str(resp.json())


def test_production_rejects_invalid_unit(valid_png_bytes: bytes) -> None:
    resp = client.post(
        "/api/analyze",
        files={"file": ("ok.png", valid_png_bytes, "image/png")},
        data={"mode": "production", "total_area": "1500", "unit": "acre"},
    )
    assert resp.status_code == 422
    assert "unit" in str(resp.json())
