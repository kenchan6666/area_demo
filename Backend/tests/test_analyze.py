"""Pytest benchmarks for POST /api/analyze endpoint (§8)."""

import logging

import pytest
from fastapi.testclient import TestClient

from app.main import app

logger = logging.getLogger(__name__)
client = TestClient(app)


def test_analyze_rejects_empty_file() -> None:
    """Empty file should return 400."""
    logger.info("test_analyze_rejects_empty_file: start")
    response = client.post("/api/analyze", files={"file": ("empty.png", b"", "image/png")})
    logger.info("test_analyze_rejects_empty_file: status=%d detail=%s", response.status_code, response.json().get("detail", ""))
    assert response.status_code == 400
    assert "空" in response.json().get("detail", "") or "empty" in response.json().get("detail", "").lower()
    logger.info("test_analyze_rejects_empty_file: pass")


def test_analyze_rejects_invalid_content(invalid_bytes: bytes) -> None:
    """Invalid file bytes should return 400."""
    logger.info("test_analyze_rejects_invalid_content: start")
    response = client.post(
        "/api/analyze",
        files={"file": ("fake.png", invalid_bytes, "image/png")},
    )
    logger.info("test_analyze_rejects_invalid_content: status=%d", response.status_code)
    assert response.status_code == 400
    logger.info("test_analyze_rejects_invalid_content: pass")


def test_analyze_rejects_small_image(small_png_bytes: bytes) -> None:
    """Image below 300x300 should return 400."""
    logger.info("test_analyze_rejects_small_image: start")
    response = client.post(
        "/api/analyze",
        files={"file": ("small.png", small_png_bytes, "image/png")},
    )
    logger.info("test_analyze_rejects_small_image: status=%d", response.status_code)
    assert response.status_code == 400
    logger.info("test_analyze_rejects_small_image: pass")


@pytest.mark.slow
def test_analyze_accepts_valid_png_returns_schema(valid_png_bytes: bytes) -> None:
    """Valid PNG should return 200 with AnalysisResultSchema shape."""
    logger.info("test_analyze_accepts_valid_png_returns_schema: start (slow test)")
    response = client.post(
        "/api/analyze",
        files={"file": ("test.png", valid_png_bytes, "image/png")},
    )
    logger.info(
        "test_analyze_accepts_valid_png_returns_schema: status=%d body_keys=%s",
        response.status_code,
        list(response.json().keys()) if response.status_code == 200 else response.text[:200],
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert "rooms" in data
    assert "total_area_sqft" in data
    assert "total_area_ping" in data
    assert "mask_base64" in data
    assert "segmentation_mask_base64" in data
    assert "scale_factor" in data
    assert isinstance(data["rooms"], list)
    assert isinstance(data["total_area_sqft"], (int, float))
    assert isinstance(data["total_area_ping"], (int, float))
    assert isinstance(data["scale_factor"], (int, float))
    assert data["scale_factor"] > 0
    logger.info("test_analyze_accepts_valid_png_returns_schema: pass rooms=%d", len(data["rooms"]))
