"""Auth service: JWT, password hashing, token generation for 015-user-auth-records.

Uses bcrypt directly (passlib 1.7.4 is incompatible with bcrypt 4+/5+).
"""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

import bcrypt
from jose import JWTError, jwt

from app.core.config import (
    get_access_token_expire_minutes,
    get_jwt_algorithm,
    get_jwt_secret,
    get_refresh_token_expire_days,
)


# ---------------------------------------------------------------------------
# Password helpers (native bcrypt)
# ---------------------------------------------------------------------------


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode(), salt).decode()


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode(), hashed.encode())
    except Exception:
        return False


# ---------------------------------------------------------------------------
# JWT helpers
# ---------------------------------------------------------------------------


def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=get_access_token_expire_minutes())
    payload = {"sub": user_id, "exp": expire, "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=get_jwt_algorithm())


def create_refresh_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=get_refresh_token_expire_days())
    payload = {"sub": user_id, "exp": expire, "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=get_jwt_algorithm())


def decode_token(token: str, expected_type: str = "access") -> str | None:
    """Decode JWT and return user_id (sub). Returns None on any error."""
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[get_jwt_algorithm()])
        if payload.get("type") != expected_type:
            return None
        return payload.get("sub")
    except JWTError:
        return None


# ---------------------------------------------------------------------------
# One-time token helpers (reserved for future password reset)
# ---------------------------------------------------------------------------


def generate_reset_token() -> str:
    return secrets.token_urlsafe(32)
