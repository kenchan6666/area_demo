"""Profile center router backed by SQLite rows.

Provides API endpoints used by the frontend profile-center feature.
"""
from __future__ import annotations

import json
import sqlite3
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Body, HTTPException

from app.core.config import get_analysis_records_dir

router = APIRouter(prefix="/api/profile-center", tags=["profile-center"])


def _db_path() -> Path:
    return get_analysis_records_dir() / "profile_center.db"


def _connect() -> sqlite3.Connection:
    connection = sqlite3.connect(_db_path())
    connection.row_factory = sqlite3.Row
    return connection


def _now_iso() -> str:
    return datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _parse_json(value: str | None, fallback: Any) -> Any:
    if not value:
        return fallback
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return fallback


def _row_to_user_profile(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "accountId": row["account_id"],
        "displayName": row["display_name"],
        "legalName": row["legal_name"],
        "email": row["email"],
        "mobile": row["mobile"],
        "avatarUrl": row["avatar_url"],
        "locale": row["locale"],
        "timezone": row["timezone"],
        "profileStatus": row["profile_status"],
        "completenessPercent": row["completeness_percent"],
        "retentionUntil": row["retention_until"],
        "deletedAt": row["deleted_at"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
        "version": row["version"],
    }


def _fetch_user_or_404(connection: sqlite3.Connection, user_id: str) -> sqlite3.Row:
    row = connection.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="profile_not_found")
    return row


def _compute_missing_items(
    role_extensions: list[dict[str, Any]],
    user_profile: dict[str, Any],
) -> list[str]:
    missing_items: list[str] = []
    for extension in role_extensions:
        required_fields = extension["requiredFields"]
        extension_data = extension["extensionData"]
        for field in required_fields:
            value = extension_data.get(field)
            if isinstance(value, str):
                if not value.strip():
                    missing_items.append(f"{extension['roleCode']}:{field}")
            elif value is None:
                missing_items.append(f"{extension['roleCode']}:{field}")

    if not str(user_profile.get("mobile", "")).strip():
        missing_items.append("shared:mobile")

    return missing_items


def _compute_overall_percent(user_profile: dict[str, Any], role_extensions: list[dict[str, Any]]) -> int:
    base = int(user_profile.get("completenessPercent", 0))
    if not role_extensions:
        return base
    role_avg = sum(int(item.get("completionPercent", 0)) for item in role_extensions) / len(role_extensions)
    return round((base + role_avg) / 2)


def init_profile_center_db() -> None:
    """Create SQLite schema and seed a minimal dataset if empty."""
    db_file = _db_path()
    db_file.parent.mkdir(parents=True, exist_ok=True)

    now = _now_iso()
    with _connect() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
              id TEXT PRIMARY KEY,
              account_id TEXT NOT NULL,
              display_name TEXT NOT NULL,
              legal_name TEXT,
              email TEXT NOT NULL,
              mobile TEXT NOT NULL,
              avatar_url TEXT,
              locale TEXT NOT NULL,
              timezone TEXT NOT NULL,
              profile_status TEXT NOT NULL,
              completeness_percent INTEGER NOT NULL,
              retention_until TEXT,
              deleted_at TEXT,
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL,
              version INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS role_extensions (
              id TEXT PRIMARY KEY,
              user_profile_id TEXT NOT NULL,
              role_code TEXT NOT NULL,
              extension_data_json TEXT NOT NULL,
              required_fields_json TEXT NOT NULL,
              completion_percent INTEGER NOT NULL,
              validation_status TEXT NOT NULL,
              updated_at TEXT NOT NULL,
              version INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS trust_badges (
              id TEXT PRIMARY KEY,
              user_profile_id TEXT NOT NULL,
              badge_level TEXT NOT NULL,
              visibility_status TEXT NOT NULL,
              eligibility_status TEXT NOT NULL,
              eligibility_reasons_json TEXT NOT NULL,
              override_status TEXT NOT NULL,
              override_request_id TEXT,
              updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS security_preferences (
              id TEXT PRIMARY KEY,
              user_profile_id TEXT NOT NULL,
              mfa_enabled INTEGER NOT NULL,
              login_alert_enabled INTEGER NOT NULL,
              device_trust_enabled INTEGER NOT NULL,
              session_timeout_minutes INTEGER NOT NULL,
              high_risk_alert_required INTEGER NOT NULL,
              updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS notification_preferences (
              id TEXT PRIMARY KEY,
              user_profile_id TEXT NOT NULL,
              channels_json TEXT NOT NULL,
              category_preferences_json TEXT NOT NULL,
              mandatory_categories_json TEXT NOT NULL,
              updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS verification_cases (
              id TEXT PRIMARY KEY,
              user_profile_id TEXT NOT NULL,
              case_type TEXT NOT NULL,
              submitted_items_json TEXT NOT NULL,
              status TEXT NOT NULL,
              reviewer_id TEXT,
              review_note TEXT,
              submitted_at TEXT NOT NULL,
              reviewed_at TEXT,
              escalation_due_at TEXT NOT NULL,
              escalated_at TEXT,
              updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS linked_records (
              id TEXT PRIMARY KEY,
              user_profile_id TEXT NOT NULL,
              source_type TEXT NOT NULL,
              source_id TEXT NOT NULL,
              status TEXT NOT NULL,
              summary TEXT NOT NULL,
              last_updated_at TEXT NOT NULL
            );
            """
        )

        existing_count = connection.execute("SELECT COUNT(1) AS c FROM users").fetchone()["c"]
        if existing_count == 0:
            connection.execute(
                """
                INSERT INTO users (
                  id, account_id, display_name, legal_name, email, mobile, avatar_url, locale,
                  timezone, profile_status, completeness_percent, retention_until, deleted_at,
                  created_at, updated_at, version
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "user-profile-100",
                    "acct-100",
                    "陳主任",
                    "MANAGEMENT",
                    "manager.chan@example.hk",
                    "+85261234567",
                    None,
                    "zh-HK",
                    "Asia/Hong_Kong",
                    "active",
                    88,
                    None,
                    None,
                    now,
                    now,
                    1,
                ),
            )

            connection.execute(
                """
                INSERT INTO role_extensions (
                  id, user_profile_id, role_code, extension_data_json, required_fields_json,
                  completion_percent, validation_status, updated_at, version
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "role-ext-100",
                    "user-profile-100",
                    "property-manager",
                    json.dumps({"organizationName": "Management Office", "serviceHotline": "+85221230000"}),
                    json.dumps(["organizationName", "serviceHotline"]),
                    100,
                    "valid",
                    now,
                    1,
                ),
            )

            connection.execute(
                """
                INSERT INTO trust_badges (
                  id, user_profile_id, badge_level, visibility_status, eligibility_status,
                  eligibility_reasons_json, override_status, override_request_id, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "trust-100",
                    "user-profile-100",
                    "verified",
                    "visible",
                    "eligible",
                    json.dumps(["db-seeded-user"]),
                    "none",
                    None,
                    now,
                ),
            )

            connection.execute(
                """
                INSERT INTO security_preferences (
                  id, user_profile_id, mfa_enabled, login_alert_enabled, device_trust_enabled,
                  session_timeout_minutes, high_risk_alert_required, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "security-100",
                    "user-profile-100",
                    1,
                    1,
                    1,
                    30,
                    1,
                    now,
                ),
            )

            connection.execute(
                """
                INSERT INTO notification_preferences (
                  id, user_profile_id, channels_json, category_preferences_json,
                  mandatory_categories_json, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    "notification-100",
                    "user-profile-100",
                    json.dumps(
                        [
                            {"channel": "email", "enabled": True},
                            {"channel": "sms", "enabled": True},
                            {"channel": "push", "enabled": False},
                            {"channel": "in_app", "enabled": True},
                        ]
                    ),
                    json.dumps(
                        [
                            {"category": "security", "enabled": True},
                            {"category": "compliance", "enabled": True},
                            {"category": "profile", "enabled": True},
                            {"category": "marketing", "enabled": False},
                            {"category": "operations", "enabled": True},
                        ]
                    ),
                    json.dumps(["security", "compliance"]),
                    now,
                ),
            )

            connection.execute(
                """
                INSERT INTO verification_cases (
                  id, user_profile_id, case_type, submitted_items_json, status, reviewer_id,
                  review_note, submitted_at, reviewed_at, escalation_due_at, escalated_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "verification-100",
                    "user-profile-100",
                    "identity",
                    json.dumps([{"itemCode": "hkid-front", "evidenceRef": "db-file-hkid-100"}]),
                    "pending_review",
                    None,
                    None,
                    now,
                    None,
                    (datetime.now(UTC) + timedelta(hours=72)).replace(microsecond=0).isoformat().replace(
                        "+00:00", "Z"
                    ),
                    None,
                    now,
                ),
            )

            connection.execute(
                """
                INSERT INTO linked_records (
                  id, user_profile_id, source_type, source_id, status, summary, last_updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "linked-rec-100",
                    "user-profile-100",
                    "project",
                    "proj-hk-001",
                    "active",
                    "Management oversight for active renovation project.",
                    now,
                ),
            )

        connection.commit()


@router.get("/users/{user_id}/workspace")
def get_profile_workspace(user_id: str) -> dict[str, Any]:
    with _connect() as connection:
        user_row = _fetch_user_or_404(connection, user_id)
        user_profile = _row_to_user_profile(user_row)

        role_rows = connection.execute(
            "SELECT * FROM role_extensions WHERE user_profile_id = ? ORDER BY updated_at DESC",
            (user_id,),
        ).fetchall()
        role_extensions = [
            {
                "id": row["id"],
                "userProfileId": row["user_profile_id"],
                "roleCode": row["role_code"],
                "extensionData": _parse_json(row["extension_data_json"], {}),
                "requiredFields": _parse_json(row["required_fields_json"], []),
                "completionPercent": row["completion_percent"],
                "validationStatus": row["validation_status"],
                "updatedAt": row["updated_at"],
                "version": row["version"],
            }
            for row in role_rows
        ]

        trust_row = connection.execute(
            "SELECT * FROM trust_badges WHERE user_profile_id = ? ORDER BY updated_at DESC LIMIT 1",
            (user_id,),
        ).fetchone()
        if not trust_row:
            raise HTTPException(status_code=404, detail="trust_badge_not_found")

        linked_rows = connection.execute(
            "SELECT * FROM linked_records WHERE user_profile_id = ?",
            (user_id,),
        ).fetchall()
        linked_summary: dict[str, int] = {}
        for row in linked_rows:
            linked_summary[row["source_type"]] = linked_summary.get(row["source_type"], 0) + 1

        missing_items = _compute_missing_items(role_extensions, user_profile)
        overall_percent = _compute_overall_percent(user_profile, role_extensions)

        return {
            "userProfile": user_profile,
            "roleExtensions": role_extensions,
            "trustBadge": {
                "id": trust_row["id"],
                "userProfileId": trust_row["user_profile_id"],
                "badgeLevel": trust_row["badge_level"],
                "visibilityStatus": trust_row["visibility_status"],
                "eligibilityStatus": trust_row["eligibility_status"],
                "eligibilityReasons": _parse_json(trust_row["eligibility_reasons_json"], []),
                "overrideStatus": trust_row["override_status"],
                "overrideRequestId": trust_row["override_request_id"],
                "updatedAt": trust_row["updated_at"],
            },
            "completeness": {
                "overallPercent": overall_percent,
                "missingItems": missing_items,
            },
            "linkedRecordsSummary": {
                "total": len(linked_rows),
                "byType": linked_summary,
            },
        }


@router.get("/users/{user_id}/security-preferences")
def get_security_preferences(user_id: str) -> dict[str, Any]:
    with _connect() as connection:
        _fetch_user_or_404(connection, user_id)
        row = connection.execute(
            "SELECT * FROM security_preferences WHERE user_profile_id = ? ORDER BY updated_at DESC LIMIT 1",
            (user_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="security_preferences_not_found")

        return {
            "securityPreferences": {
                "id": row["id"],
                "userProfileId": row["user_profile_id"],
                "mfaEnabled": bool(row["mfa_enabled"]),
                "loginAlertEnabled": bool(row["login_alert_enabled"]),
                "deviceTrustEnabled": bool(row["device_trust_enabled"]),
                "sessionTimeoutMinutes": row["session_timeout_minutes"],
                "highRiskAlertRequired": bool(row["high_risk_alert_required"]),
                "updatedAt": row["updated_at"],
            }
        }


@router.get("/users/{user_id}/notification-preferences")
def get_notification_preferences(user_id: str) -> dict[str, Any]:
    with _connect() as connection:
        _fetch_user_or_404(connection, user_id)
        row = connection.execute(
            "SELECT * FROM notification_preferences WHERE user_profile_id = ? ORDER BY updated_at DESC LIMIT 1",
            (user_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="notification_preferences_not_found")

        return {
            "notificationPreferences": {
                "id": row["id"],
                "userProfileId": row["user_profile_id"],
                "channels": _parse_json(row["channels_json"], []),
                "categoryPreferences": _parse_json(row["category_preferences_json"], []),
                "mandatoryCategories": _parse_json(row["mandatory_categories_json"], []),
                "updatedAt": row["updated_at"],
            }
        }


@router.get("/users/{user_id}/verification-cases")
def list_verification_cases(user_id: str) -> dict[str, Any]:
    with _connect() as connection:
        _fetch_user_or_404(connection, user_id)
        rows = connection.execute(
            "SELECT * FROM verification_cases WHERE user_profile_id = ? ORDER BY submitted_at DESC",
            (user_id,),
        ).fetchall()

        cases = [
            {
                "id": row["id"],
                "userProfileId": row["user_profile_id"],
                "caseType": row["case_type"],
                "submittedItems": _parse_json(row["submitted_items_json"], []),
                "status": row["status"],
                "reviewerId": row["reviewer_id"],
                "reviewNote": row["review_note"],
                "submittedAt": row["submitted_at"],
                "reviewedAt": row["reviewed_at"],
                "escalationDueAt": row["escalation_due_at"],
                "escalatedAt": row["escalated_at"],
                "updatedAt": row["updated_at"],
            }
            for row in rows
        ]

        return {
            "cases": cases,
            "counts": {
                "pending_review": sum(1 for item in cases if item["status"] == "pending_review"),
                "escalated": sum(1 for item in cases if item["status"] == "escalated"),
                "resubmission_required": sum(
                    1 for item in cases if item["status"] == "resubmission_required"
                ),
            },
        }


@router.get("/users/{user_id}/trust-badge")
def get_trust_badge(user_id: str) -> dict[str, Any]:
    with _connect() as connection:
        _fetch_user_or_404(connection, user_id)
        row = connection.execute(
            "SELECT * FROM trust_badges WHERE user_profile_id = ? ORDER BY updated_at DESC LIMIT 1",
            (user_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="trust_badge_not_found")

        return {
            "trustBadge": {
                "id": row["id"],
                "userProfileId": row["user_profile_id"],
                "badgeLevel": row["badge_level"],
                "visibilityStatus": row["visibility_status"],
                "eligibilityStatus": row["eligibility_status"],
                "eligibilityReasons": _parse_json(row["eligibility_reasons_json"], []),
                "overrideStatus": row["override_status"],
                "overrideRequestId": row["override_request_id"],
                "updatedAt": row["updated_at"],
            }
        }


@router.post("/admin/users/search")
def search_users(payload: dict[str, Any] = Body(default_factory=dict)) -> dict[str, Any]:
    query = str(payload.get("query") or "").strip().lower()
    account_status = payload.get("accountStatus") or []
    page = max(1, int(payload.get("page") or 1))
    page_size = max(1, min(100, int(payload.get("pageSize") or 20)))

    with _connect() as connection:
        rows = connection.execute("SELECT * FROM users ORDER BY updated_at DESC").fetchall()
        users = [_row_to_user_profile(row) for row in rows]

    if query:
        users = [
            user
            for user in users
            if query in str(user["displayName"]).lower()
            or query in str(user["email"]).lower()
            or query in str(user["accountId"]).lower()
        ]

    if account_status:
        account_status_set = {str(item) for item in account_status}
        users = [user for user in users if str(user["profileStatus"]) in account_status_set]

    total = len(users)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "users": users[start:end],
        "total": total,
    }
