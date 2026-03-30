"""Mongo-backed progress state persistence."""

from __future__ import annotations

import os
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any

from pymongo import MongoClient

MONGO_URI = os.environ.get("MONGODB_URI", "mongodb://localhost:27017/")
MONGO_DB = os.environ.get("MONGODB_DB", "floorplan_analyzer")
MONGO_COLLECTION = os.environ.get("MONGODB_PROGRESS_COLLECTION", "progress_tracking")


@lru_cache(maxsize=1)
def _get_collection():
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
    db = client[MONGO_DB]
    collection = db[MONGO_COLLECTION]
    collection.create_index("analysis_id", unique=True)
    return collection


def get_progress_state(analysis_id: str) -> dict[str, Any] | None:
    doc = _get_collection().find_one({"analysis_id": analysis_id}, {"_id": 0})
    if not doc:
        return None
    return doc


def get_latest_progress_state() -> dict[str, Any] | None:
    doc = _get_collection().find_one(filter={}, projection={"_id": 0}, sort=[("updated_at", -1)])
    if not doc:
        return None
    return doc


def upsert_progress_state(state: dict[str, Any]) -> dict[str, Any]:
    payload = dict(state)
    payload["updated_at"] = datetime.now(timezone.utc).isoformat()
    _get_collection().update_one(
        {"analysis_id": payload["analysis_id"]},
        {"$set": payload},
        upsert=True,
    )
    return payload
