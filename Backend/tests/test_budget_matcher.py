from app.schemas import BudgetAliasMapItemSchema
from app.services.budget.matcher import build_alias_lookup, match_room_type


def test_alias_lookup_and_match_supports_synonyms() -> None:
    lookup = build_alias_lookup(
        [
            BudgetAliasMapItemSchema(alias="kit", room_type="kitchen"),
            BudgetAliasMapItemSchema(alias="厨房", room_type="kitchen"),
        ]
    )
    room_type, status, reason = match_room_type("厨房", lookup)
    assert room_type == "kitchen"
    assert status == "matched"
    assert reason is None


def test_alias_conflict_marks_rule_conflict() -> None:
    lookup = build_alias_lookup(
        [
            BudgetAliasMapItemSchema(alias="wc", room_type="bathroom"),
            BudgetAliasMapItemSchema(alias="wc", room_type="kitchen"),
        ]
    )
    room_type, status, reason = match_room_type("wc", lookup)
    assert room_type is None
    assert status == "rule_conflict"
    assert reason == "alias_conflict:wc"
