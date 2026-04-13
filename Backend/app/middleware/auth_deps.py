"""FastAPI dependency helpers for 015-user-auth-records.

Provides:
- get_current_user: Requires authenticated user (raises 401 otherwise)
- get_optional_user: Returns user if authenticated, None otherwise
"""
from __future__ import annotations

from typing import Any

from fastapi import Cookie, HTTPException, status

from app.services.auth_service import decode_token
from app.services.user_store import get_user_by_id


async def get_current_user(
    access_token: str | None = Cookie(default=None),
) -> dict[str, Any]:
    """Inject current authenticated user. Raises 401 if not authenticated."""
    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="未登录或 Token 已过期",
        )
    user_id = decode_token(access_token, expected_type="access")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token 无效或已过期",
        )
    user = get_user_by_id(user_id)
    if not user or user.get("deleted_at") is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户不存在",
        )
    return user


async def get_optional_user(
    access_token: str | None = Cookie(default=None),
) -> dict[str, Any] | None:
    """Inject current user if authenticated, None otherwise. Never raises."""
    if not access_token:
        return None
    user_id = decode_token(access_token, expected_type="access")
    if not user_id:
        return None
    user = get_user_by_id(user_id)
    if not user or user.get("deleted_at") is not None:
        return None
    return user
