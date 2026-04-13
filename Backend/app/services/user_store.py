"""MongoDB user store for 015-user-auth-records.

Uses username (not email) as primary identifier.
"""
from __future__ import annotations

import os
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any

from bson import ObjectId
from pymongo import MongoClient


@lru_cache(maxsize=1)
def _get_users_col():
    client = MongoClient(
        os.environ.get("MONGODB_URI", "mongodb://localhost:27017/"),
        serverSelectionTimeoutMS=3000,
    )
    db = client[os.environ.get("MONGODB_DB", "floorplan_analyzer")]
    col = db["users"]
    col.create_index("username", unique=True)
    col.create_index("google_id", sparse=True)
    col.create_index("reset_token", sparse=True)
    return col


def _serialize(doc: dict | None) -> dict | None:
    if doc is None:
        return None
    result = dict(doc)
    if "_id" in result:
        result["id"] = str(result.pop("_id"))
    return result


def get_user_by_username(username: str) -> dict[str, Any] | None:
    doc = _get_users_col().find_one({"username": username.lower()})
    return _serialize(doc)


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    try:
        doc = _get_users_col().find_one({"_id": ObjectId(user_id)})
    except Exception:
        return None
    return _serialize(doc)


def get_user_by_google_id(google_id: str) -> dict[str, Any] | None:
    doc = _get_users_col().find_one({"google_id": google_id})
    return _serialize(doc)


def get_user_by_reset_token(token: str) -> dict[str, Any] | None:
    doc = _get_users_col().find_one({"reset_token": token})
    return _serialize(doc)


def create_user(
    username: str,
    hashed_password: str | None,
    display_name: str,
    google_id: str | None = None,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    doc: dict[str, Any] = {
        "username": username.lower(),
        "hashed_password": hashed_password,
        "google_id": google_id,
        "display_name": display_name,
        "role": "owner",
        "login_attempts": 0,
        "locked_until": None,
        "created_at": now,
        "last_login": None,
        "deleted_at": None,
    }
    result = _get_users_col().insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc


def update_user(user_id: str, updates: dict[str, Any]) -> None:
    _get_users_col().update_one(
        {"_id": ObjectId(user_id)},
        {"$set": updates},
    )


def increment_login_attempts(user_id: str) -> int:
    result = _get_users_col().find_one_and_update(
        {"_id": ObjectId(user_id)},
        {"$inc": {"login_attempts": 1}},
        return_document=True,
    )
    return result["login_attempts"] if result else 0


def reset_login_attempts(user_id: str) -> None:
    _get_users_col().update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {
            "login_attempts": 0,
            "locked_until": None,
            "last_login": datetime.now(timezone.utc),
        }},
    )
