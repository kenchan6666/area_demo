"""MongoDB store for 016-timeline-node-detail.

Collection: timeline_node_details
Unique index: (project_id, item_code, date)
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any

from pymongo import MongoClient, ASCENDING


@lru_cache(maxsize=1)
def _get_db():
    client = MongoClient(
        os.environ.get("MONGODB_URI", "mongodb://localhost:27017/"),
        serverSelectionTimeoutMS=3000,
    )
    return client[os.environ.get("MONGODB_DB", "floorplan_analyzer")]


def _get_col():
    col = _get_db()["timeline_node_details"]
    col.create_index(
        [("project_id", ASCENDING), ("item_code", ASCENDING), ("date", ASCENDING)],
        unique=True,
    )
    col.create_index([("project_id", ASCENDING), ("date", ASCENDING)])
    return col


def _serialize(doc: dict | None) -> dict | None:
    if doc is None:
        return None
    result = dict(doc)
    result.pop("_id", None)
    return result


def _make_default(project_id: str, item_code: str, date: str) -> dict[str, Any]:
    return {
        "project_id": project_id,
        "item_code": item_code,
        "date": date,
        "custom_prompt": None,
        "is_completed": False,
        "completed_at": None,
        "completion_photos": [],
    }


def get_node_detail(project_id: str, item_code: str, date: str) -> dict[str, Any]:
    doc = _get_col().find_one(
        {"project_id": project_id, "item_code": item_code, "date": date}
    )
    if doc is None:
        return _make_default(project_id, item_code, date)
    return _serialize(doc)  # type: ignore[return-value]


def upsert_node_detail(
    project_id: str,
    item_code: str,
    date: str,
    data: dict[str, Any],
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    set_fields: dict[str, Any] = {"updated_at": now}

    if "custom_prompt" in data:
        set_fields["custom_prompt"] = data["custom_prompt"]

    if "is_completed" in data:
        is_completed = bool(data["is_completed"])
        set_fields["is_completed"] = is_completed
        set_fields["completed_at"] = now if is_completed else None

    # $setOnInsert only contains fields that are NOT already in $set,
    # to avoid MongoDB path conflict error (code 40).
    insert_only: dict[str, Any] = {"created_at": now, "completion_photos": []}
    if "custom_prompt" not in set_fields:
        insert_only["custom_prompt"] = None
    if "is_completed" not in set_fields:
        insert_only["is_completed"] = False
    if "completed_at" not in set_fields:
        insert_only["completed_at"] = None

    _get_col().update_one(
        {"project_id": project_id, "item_code": item_code, "date": date},
        {
            "$set": set_fields,
            "$setOnInsert": insert_only,
        },
        upsert=True,
    )
    return get_node_detail(project_id, item_code, date)


def list_project_nodes(
    project_id: str,
    date_from: str | None = None,
    date_to: str | None = None,
) -> list[dict[str, Any]]:
    query: dict[str, Any] = {"project_id": project_id}
    if date_from or date_to:
        date_filter: dict[str, Any] = {}
        if date_from:
            date_filter["$gte"] = date_from
        if date_to:
            date_filter["$lte"] = date_to
        query["date"] = date_filter
    cursor = _get_col().find(query)
    return [_serialize(doc) for doc in cursor]  # type: ignore[misc]


def add_photo(
    project_id: str,
    item_code: str,
    date: str,
    file_bytes: bytes,
    extension: str,
    uploads_dir: Path,
) -> dict[str, Any]:
    photo_id = str(uuid.uuid4())
    filename = f"{photo_id}{extension}"
    file_path = uploads_dir / filename
    file_path.write_bytes(file_bytes)

    now = datetime.now(timezone.utc)
    photo_entry = {
        "photo_id": photo_id,
        "url": f"/static/uploads/timeline/{filename}",
        "uploaded_at": now,
    }

    _get_col().update_one(
        {"project_id": project_id, "item_code": item_code, "date": date},
        {
            "$push": {"completion_photos": photo_entry},
            "$set": {"updated_at": now},
            "$setOnInsert": {
                "custom_prompt": None,
                "is_completed": False,
                "completed_at": None,
                "created_at": now,
            },
        },
        upsert=True,
    )
    return {
        "photo_id": photo_id,
        "url": photo_entry["url"],
        "uploaded_at": now,
    }


def remove_photo(
    project_id: str,
    item_code: str,
    date: str,
    photo_id: str,
    uploads_dir: Path,
) -> bool:
    doc = _get_col().find_one(
        {"project_id": project_id, "item_code": item_code, "date": date}
    )
    if not doc:
        return False

    photos: list[dict] = doc.get("completion_photos", [])
    target = next((p for p in photos if p["photo_id"] == photo_id), None)
    if not target:
        return False

    filename = Path(target["url"]).name
    file_path = uploads_dir / filename
    if file_path.exists():
        file_path.unlink()

    now = datetime.now(timezone.utc)
    _get_col().update_one(
        {"project_id": project_id, "item_code": item_code, "date": date},
        {
            "$pull": {"completion_photos": {"photo_id": photo_id}},
            "$set": {"updated_at": now},
        },
    )
    return True
