from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_budget_estimate_endpoint_returns_summary() -> None:
    payload = {
        "analysis_id": "a3",
        "level": "medium",
        "currency": "HKD",
        "reference_mode": "unit_cost_table",
        "rooms": [
            {"room_id": "r1", "name": "厨房", "area": {"value": 40, "unit": "sqft"}},
            {"room_id": "r2", "name": "unknown", "area": {"value": 50, "unit": "sqft"}},
        ],
        "alias_map": [{"alias": "厨房", "room_type": "kitchen"}],
        "unit_cost_rules": [
            {
                "room_type": "kitchen",
                "level": "medium",
                "unit_price": 500,
                "currency": "HKD",
                "area_unit": "sqft",
                "enabled": True,
            }
        ],
        "work_breakdown_rules": [],
        "actual_quotes": [],
    }
    resp = client.post("/api/budget/estimate", json=payload)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["summary"]["total_amount"] == 20000.0
    assert body["summary"]["matched_count"] == 1
    assert body["summary"]["unmatched_count"] == 1
    assert len(body["rooms"]) == 2


def test_budget_estimate_rejects_empty_rooms() -> None:
    payload = {
        "analysis_id": "a4",
        "level": "medium",
        "currency": "HKD",
        "reference_mode": "unit_cost_table",
        "rooms": [],
        "alias_map": [],
        "unit_cost_rules": [],
        "work_breakdown_rules": [],
        "actual_quotes": [],
    }
    resp = client.post("/api/budget/estimate", json=payload)
    assert resp.status_code == 422
