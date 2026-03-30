"""Shared utility helpers for budget estimation."""

from __future__ import annotations

import re


_PING_TO_SQFT = 35.583177
_M2_TO_SQFT = 10.76391041671


def normalize_room_name(name: str) -> str:
    """Normalize OCR room text for alias matching."""
    if not name:
        return ""
    normalized = name.strip().lower()
    normalized = re.sub(r"[\s\-_]+", "", normalized)
    return normalized


def convert_area(value: float, from_unit: str, to_unit: str) -> float:
    """Convert area values among sqft/ping/m2."""
    from_u = (from_unit or "").strip().lower()
    to_u = (to_unit or "").strip().lower()
    if from_u == to_u:
        return value

    if from_u == "sqft":
        sqft = value
    elif from_u == "ping":
        sqft = value * _PING_TO_SQFT
    elif from_u == "m2":
        sqft = value * _M2_TO_SQFT
    else:
        raise ValueError(f"Unsupported area unit: {from_unit}")

    if to_u == "sqft":
        return sqft
    if to_u == "ping":
        return sqft / _PING_TO_SQFT
    if to_u == "m2":
        return sqft / _M2_TO_SQFT
    raise ValueError(f"Unsupported area unit: {to_unit}")


def clamp_non_negative(value: float) -> float:
    """Keep numeric output non-negative for safer UI rendering."""
    return value if value >= 0 else 0.0
