from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_analyze_endpoint_still_requires_file() -> None:
    resp = client.post("/api/analyze", data={"mode": "production", "total_area": "120", "unit": "sqft"})
    assert resp.status_code == 422
    assert "file" in str(resp.json())
