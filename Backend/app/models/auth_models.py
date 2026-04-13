"""Pydantic models for 015-user-auth-records."""
from __future__ import annotations

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------


class RegisterRequest(BaseModel):
    username: str = Field(min_length=2, max_length=30, description="用户名，2-30 个字符，仅限字母数字下划线")
    password: str = Field(min_length=6, description="最少 6 个字符")
    display_name: str = Field(min_length=1, max_length=50)


class LoginRequest(BaseModel):
    username: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8)


# ---------------------------------------------------------------------------
# Response models
# ---------------------------------------------------------------------------


class UserPublic(BaseModel):
    id: str
    username: str
    display_name: str
    role: str


class AuthResponse(BaseModel):
    message: str
    user: UserPublic


# ---------------------------------------------------------------------------
# Record models
# ---------------------------------------------------------------------------


class RoomArea(BaseModel):
    name: str
    area_sqft: float = Field(gt=0)
    area_sqm: float = Field(gt=0)
    label: str | None = None


class AreaRecordCreate(BaseModel):
    analysis_id: str | None = None
    total_area_sqft: float = Field(gt=0)
    total_area_sqm: float = Field(gt=0)
    rooms: list[RoomArea] = Field(min_length=1)
    floor_plan_filename: str | None = None


class QuoteLineItem(BaseModel):
    room_name: str
    category: str
    unit: str
    quantity: float = Field(gt=0)
    unit_cost_low: float = Field(ge=0)
    unit_cost_high: float = Field(ge=0)
    subtotal_low: float = Field(ge=0)
    subtotal_high: float = Field(ge=0)


class QuoteRecordCreate(BaseModel):
    area_record_id: str | None = None
    total_low: float = Field(gt=0)
    total_high: float = Field(gt=0)
    line_items: list[QuoteLineItem] = Field(min_length=1)
    notes: str | None = None
