"""Tests for 016-timeline-node-detail: timeline_nodes router and store."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.middleware.auth_deps import get_current_user

PROJECT_ID = "proj-test-001"
ITEM_CODE = "demolition"
DATE = "2026-06-01"
BASE = f"/api/timeline/nodes/{PROJECT_ID}/{ITEM_CODE}/{DATE}"

_DEFAULT_NODE: dict[str, Any] = {
    "project_id": PROJECT_ID,
    "item_code": ITEM_CODE,
    "date": DATE,
    "custom_prompt": None,
    "is_completed": False,
    "completed_at": None,
    "completion_photos": [],
}

_MOCK_USER = {"id": "user-001", "username": "tester", "display_name": "Tester", "role": "user"}


@pytest.fixture(autouse=True)
def override_auth():
    app.dependency_overrides[get_current_user] = lambda: _MOCK_USER
    yield
    app.dependency_overrides.clear()


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


class TestGetNodeDetail:
    def test_returns_default_when_not_exists(self, client: TestClient):
        with patch(
            "app.services.timeline_node_store.get_node_detail",
            return_value=dict(_DEFAULT_NODE),
        ):
            resp = client.get(BASE)
        assert resp.status_code == 200
        data = resp.json()
        assert data["is_completed"] is False
        assert data["custom_prompt"] is None
        assert data["completion_photos"] == []

    def test_returns_stored_node(self, client: TestClient):
        stored = {**_DEFAULT_NODE, "custom_prompt": "請完成拆除", "is_completed": True}
        with patch(
            "app.services.timeline_node_store.get_node_detail",
            return_value=stored,
        ):
            resp = client.get(BASE)
        assert resp.status_code == 200
        assert resp.json()["custom_prompt"] == "請完成拆除"


class TestUpsertNodeDetail:
    def test_mark_completed_sets_completed_at(self, client: TestClient):
        now = datetime.now(timezone.utc)
        returned = {
            **_DEFAULT_NODE,
            "is_completed": True,
            "completed_at": now.isoformat(),
        }
        with patch(
            "app.services.timeline_node_store.upsert_node_detail",
            return_value=returned,
        ):
            resp = client.put(BASE, json={"is_completed": True})
        assert resp.status_code == 200
        data = resp.json()
        assert data["is_completed"] is True
        assert data["completed_at"] is not None

    def test_unmark_completed_clears_completed_at(self, client: TestClient):
        returned = {**_DEFAULT_NODE, "is_completed": False, "completed_at": None}
        with patch(
            "app.services.timeline_node_store.upsert_node_detail",
            return_value=returned,
        ):
            resp = client.put(BASE, json={"is_completed": False})
        assert resp.status_code == 200
        assert resp.json()["completed_at"] is None

    def test_custom_prompt_update(self, client: TestClient):
        returned = {**_DEFAULT_NODE, "custom_prompt": "自定義提示"}
        with patch(
            "app.services.timeline_node_store.upsert_node_detail",
            return_value=returned,
        ):
            resp = client.put(BASE, json={"custom_prompt": "自定義提示"})
        assert resp.status_code == 200
        assert resp.json()["custom_prompt"] == "自定義提示"


class TestUploadPhoto:
    def test_rejects_unsupported_type(self, client: TestClient):
        resp = client.post(
            f"{BASE}/photos",
            files={"file": ("test.gif", b"GIF89a", "image/gif")},
        )
        assert resp.status_code == 400
        assert "不支持" in resp.json()["detail"]

    def test_rejects_when_limit_reached(self, client: TestClient):
        full_node = {
            **_DEFAULT_NODE,
            "completion_photos": [
                {
                    "photo_id": f"p{i}",
                    "url": f"/static/{i}.jpg",
                    "uploaded_at": "2026-01-01T00:00:00Z",
                }
                for i in range(20)
            ],
        }
        with patch(
            "app.services.timeline_node_store.get_node_detail",
            return_value=full_node,
        ):
            resp = client.post(
                f"{BASE}/photos",
                files={"file": ("test.jpg", b"\xff\xd8\xff", "image/jpeg")},
            )
        assert resp.status_code == 422

    def test_accepts_jpeg(self, client: TestClient):
        photo_result = {
            "photo_id": "test-uuid",
            "url": "/static/uploads/timeline/test-uuid.jpg",
            "uploaded_at": datetime.now(timezone.utc),
        }
        with (
            patch(
                "app.services.timeline_node_store.get_node_detail",
                return_value=dict(_DEFAULT_NODE),
            ),
            patch(
                "app.services.timeline_node_store.add_photo",
                return_value=photo_result,
            ),
        ):
            resp = client.post(
                f"{BASE}/photos",
                files={"file": ("test.jpg", b"\xff\xd8\xff\xe0", "image/jpeg")},
            )
        assert resp.status_code == 201
        assert resp.json()["photo_id"] == "test-uuid"


class TestDeletePhoto:
    def test_returns_404_when_not_found(self, client: TestClient):
        with patch(
            "app.services.timeline_node_store.remove_photo",
            return_value=False,
        ):
            resp = client.delete(f"{BASE}/photos/nonexistent-id")
        assert resp.status_code == 404

    def test_returns_204_on_success(self, client: TestClient):
        with patch(
            "app.services.timeline_node_store.remove_photo",
            return_value=True,
        ):
            resp = client.delete(f"{BASE}/photos/some-photo-id")
        assert resp.status_code == 204
