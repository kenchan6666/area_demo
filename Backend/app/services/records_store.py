"""MongoDB records store for 015-user-auth-records.

Handles area_records and quote_records collections.
"""
from __future__ import annotations

import os
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any

from bson import ObjectId
from pymongo import MongoClient, DESCENDING


@lru_cache(maxsize=1)
def _get_db():
    client = MongoClient(
        os.environ.get("MONGODB_URI", "mongodb://localhost:27017/"),
        serverSelectionTimeoutMS=3000,
    )
    return client[os.environ.get("MONGODB_DB", "floorplan_analyzer")]


def _get_area_col():
    col = _get_db()["area_records"]
    col.create_index([("user_id", 1), ("created_at", DESCENDING)])
    return col


def _get_quote_col():
    col = _get_db()["quote_records"]
    col.create_index([("user_id", 1), ("created_at", DESCENDING)])
    return col


def _serialize(doc: dict | None) -> dict | None:
    if doc is None:
        return None
    result = dict(doc)
    if "_id" in result:
        result["id"] = str(result.pop("_id"))
    return result


# ---------------------------------------------------------------------------
# Area records
# ---------------------------------------------------------------------------


def save_area_record(user_id: str, data: dict[str, Any]) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    doc = {
        "user_id": user_id,
        "analysis_id": data.get("analysis_id"),
        "total_area_sqft": data["total_area_sqft"],
        "total_area_sqm": data["total_area_sqm"],
        "total_area_ping": data.get("total_area_ping"),
        "total_area_input": data.get("total_area_input"),
        "unit": data.get("unit", "sqft"),
        "rooms": data["rooms"],
        "floor_plan_filename": data.get("floor_plan_filename"),
        "original_image_base64": data.get("original_image_base64"),
        "image_width": data.get("image_width"),
        "image_height": data.get("image_height"),
        "created_at": now,
    }
    result = _get_area_col().insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc["user_id"] = user_id
    return doc


def list_area_records(user_id: str, limit: int = 20, offset: int = 0) -> list[dict[str, Any]]:
    cursor = (
        _get_area_col()
        .find({"user_id": user_id})
        .sort("created_at", DESCENDING)
        .skip(offset)
        .limit(limit)
    )
    return [_serialize(doc) for doc in cursor]


def get_area_record(record_id: str, user_id: str) -> dict[str, Any] | None:
    try:
        doc = _get_area_col().find_one({"_id": ObjectId(record_id), "user_id": user_id})
    except Exception:
        return None
    return _serialize(doc)


def sync_area_record_rooms(
    user_id: str,
    analysis_id: str,
    rooms: list[dict[str, Any]],
    total_area_sqft: float,
    total_area_ping: float,
) -> bool:
    """Update rooms and totals for an existing area_record identified by analysis_id.

    Returns True if a document was updated, False if not found.
    """
    result = _get_area_col().update_one(
        {"user_id": user_id, "analysis_id": analysis_id},
        {
            "$set": {
                "rooms": rooms,
                "total_area_sqft": total_area_sqft,
                "total_area_ping": total_area_ping,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return result.matched_count > 0


# ---------------------------------------------------------------------------
# Quote records
# ---------------------------------------------------------------------------


def save_quote_record(user_id: str, data: dict[str, Any]) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    doc = {
        "user_id": user_id,
        "area_record_id": data.get("area_record_id"),
        "total_low": data["total_low"],
        "total_high": data["total_high"],
        "line_items": data["line_items"],
        "notes": data.get("notes"),
        "created_at": now,
    }
    result = _get_quote_col().insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc["user_id"] = user_id
    return doc


def list_quote_records(user_id: str, limit: int = 20, offset: int = 0) -> list[dict[str, Any]]:
    cursor = (
        _get_quote_col()
        .find({"user_id": user_id})
        .sort("created_at", DESCENDING)
        .skip(offset)
        .limit(limit)
    )
    return [_serialize(doc) for doc in cursor]


def get_quote_record(record_id: str, user_id: str) -> dict[str, Any] | None:
    try:
        doc = _get_quote_col().find_one({"_id": ObjectId(record_id), "user_id": user_id})
    except Exception:
        return None
    return _serialize(doc)
