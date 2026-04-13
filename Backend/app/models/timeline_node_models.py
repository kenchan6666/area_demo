"""Pydantic models for 016-timeline-node-detail."""
from __future__ import annotations

import re
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class CompletionPhoto(BaseModel):
    photo_id: str
    url: str
    uploaded_at: datetime


class TimelineNodeDetail(BaseModel):
    project_id: str
    item_code: str
    date: str = Field(description="ISO 8601 date YYYY-MM-DD")
    custom_prompt: Optional[str] = Field(default=None, max_length=200)
    is_completed: bool = False
    completed_at: Optional[datetime] = None
    completion_photos: list[CompletionPhoto] = Field(default_factory=list)

    @field_validator("date")
    @classmethod
    def validate_date_format(cls, v: str) -> str:
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", v):
            raise ValueError("date must be YYYY-MM-DD format")
        return v


class UpdateNodeDetailRequest(BaseModel):
    custom_prompt: Optional[str] = Field(default=None, max_length=200)
    is_completed: Optional[bool] = None


class UploadPhotoResponse(BaseModel):
    photo_id: str
    url: str
    uploaded_at: datetime


class NodeListResponse(BaseModel):
    nodes: list[TimelineNodeDetail]
    count: int
