"""Auth router for 015-user-auth-records.

Username + password authentication (no email verification).

Endpoints:
  POST   /api/auth/register
  POST   /api/auth/login
  POST   /api/auth/refresh
  GET    /api/auth/me
  POST   /api/auth/logout
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response, status

from app.middleware.auth_deps import get_current_user
from app.models.auth_models import (
    LoginRequest,
    RegisterRequest,
    UserPublic,
)
from app.services.auth_service import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.services import user_store

router = APIRouter(prefix="/api/auth", tags=["auth"])

_LOCK_ATTEMPTS = 5
_LOCK_MINUTES = 5


def _user_to_public(u: dict[str, Any]) -> UserPublic:
    return UserPublic(
        id=u["id"],
        username=u.get("username", ""),
        display_name=u.get("display_name", ""),
        role=u.get("role", "owner"),
    )


def _set_auth_cookies(response: Response, user_id: str) -> None:
    access_token = create_access_token(user_id)
    refresh_token = create_refresh_token(user_id)
    _kw: dict[str, Any] = dict(httponly=True, samesite="strict", secure=False)
    response.set_cookie("access_token", access_token, max_age=3600, **_kw)
    response.set_cookie(
        "refresh_token", refresh_token, max_age=2592000,
        path="/api/auth/refresh", **_kw
    )


def _clear_auth_cookies(response: Response) -> None:
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token", path="/api/auth/refresh")


# ---------------------------------------------------------------------------
# Register
# ---------------------------------------------------------------------------


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest) -> dict:
    existing = user_store.get_user_by_username(payload.username)
    if existing:
        raise HTTPException(status_code=409, detail="该用户名已被注册")

    # Validate username characters
    import re
    if not re.match(r'^[a-zA-Z0-9_\u4e00-\u9fff]+$', payload.username):
        raise HTTPException(status_code=422, detail="用户名只能包含字母、数字、下划线或中文")

    hashed = hash_password(payload.password)
    user = user_store.create_user(
        username=payload.username,
        hashed_password=hashed,
        display_name=payload.display_name,
    )
    return {"message": "注册成功", "user": _user_to_public(user).model_dump()}


# ---------------------------------------------------------------------------
# Login
# ---------------------------------------------------------------------------


@router.post("/login")
async def login(payload: LoginRequest, response: Response) -> dict:
    user = user_store.get_user_by_username(payload.username)
    if not user:
        raise HTTPException(status_code=401, detail="用户名或密码不正确")

    locked_until: datetime | None = user.get("locked_until")
    if locked_until:
        lu = locked_until.replace(tzinfo=timezone.utc) if locked_until.tzinfo is None else locked_until
        if datetime.now(timezone.utc) < lu:
            remaining = int((lu - datetime.now(timezone.utc)).total_seconds() / 60) + 1
            raise HTTPException(status_code=429, detail=f"账号已锁定，请 {remaining} 分钟后再试")
        user_store.update_user(user["id"], {"locked_until": None, "login_attempts": 0})

    if not verify_password(payload.password, user.get("hashed_password", "")):
        attempts = user_store.increment_login_attempts(user["id"])
        if attempts >= _LOCK_ATTEMPTS:
            lock_exp = datetime.now(timezone.utc) + timedelta(minutes=_LOCK_MINUTES)
            user_store.update_user(user["id"], {"locked_until": lock_exp})
            raise HTTPException(status_code=429, detail="登录失败次数过多，账号已锁定 5 分钟")
        raise HTTPException(status_code=401, detail="用户名或密码不正确")

    user_store.reset_login_attempts(user["id"])
    _set_auth_cookies(response, user["id"])
    return {"message": "登录成功", "user": _user_to_public(user).model_dump()}


# ---------------------------------------------------------------------------
# Refresh
# ---------------------------------------------------------------------------


@router.post("/refresh")
async def refresh(response: Response, refresh_token: str | None = Cookie(default=None)) -> dict:
    if not refresh_token:
        raise HTTPException(status_code=401, detail="未提供 Refresh Token")
    user_id = decode_token(refresh_token, expected_type="refresh")
    if not user_id:
        raise HTTPException(status_code=401, detail="Refresh Token 无效或已过期")
    user = user_store.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="用户不存在")
    _set_auth_cookies(response, user_id)
    return {"message": "Token 已刷新"}


# ---------------------------------------------------------------------------
# Me
# ---------------------------------------------------------------------------


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)) -> dict:
    return _user_to_public(current_user).model_dump()


# ---------------------------------------------------------------------------
# Logout
# ---------------------------------------------------------------------------


@router.post("/logout")
async def logout(response: Response) -> dict:
    _clear_auth_cookies(response)
    return {"message": "已退出登录"}
