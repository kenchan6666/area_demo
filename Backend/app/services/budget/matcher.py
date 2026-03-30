"""Room alias matcher for budget pipeline."""

from __future__ import annotations

from app.schemas import BudgetAliasMapItemSchema
from app.services.budget.utils import normalize_room_name


def build_alias_lookup(alias_map: list[BudgetAliasMapItemSchema]) -> dict[str, str]:
    """Create normalized alias lookup and detect conflicting mapping."""
    lookup: dict[str, str] = {}
    for item in alias_map:
        alias_key = normalize_room_name(item.alias)
        if not alias_key:
            continue
        if alias_key in lookup and lookup[alias_key] != item.room_type:
            lookup[alias_key] = "__CONFLICT__"
            continue
        lookup[alias_key] = item.room_type
    return lookup


def match_room_type(room_name: str, alias_lookup: dict[str, str]) -> tuple[str | None, str, str | None]:
    """Match room name to room type and return status metadata."""
    key = normalize_room_name(room_name)
    if not key:
        return None, "unmatched", "empty_room_name"
    room_type = alias_lookup.get(key)
    if room_type is None:
        return None, "unmatched", f"no_alias_for:{room_name}"
    if room_type == "__CONFLICT__":
        return None, "rule_conflict", f"alias_conflict:{room_name}"
    return room_type, "matched", None
