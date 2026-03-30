"""Core room/work-level budget estimation service."""

from __future__ import annotations

from collections import defaultdict

from app.schemas import (
    BudgetActualQuoteItemSchema,
    BudgetAliasMapItemSchema,
    BudgetEstimateRequestSchema,
    BudgetEstimateResponseSchema,
    BudgetRoomInputSchema,
    BudgetRoomResultItemSchema,
    BudgetSummarySchema,
    BudgetTopRoomItemSchema,
    BudgetUnitCostRuleItemSchema,
    BudgetVisualizationSchema,
    BudgetWorkBreakdownRuleItemSchema,
    BudgetWorkDistributionItemSchema,
    BudgetWorkItemSchema,
)
from app.services.budget.deviation import compute_deviation_item
from app.services.budget.matcher import build_alias_lookup, match_room_type
from app.services.budget.utils import clamp_non_negative, convert_area


def _build_rule_lookup(
    rules: list[BudgetUnitCostRuleItemSchema], level: str
) -> tuple[dict[str, BudgetUnitCostRuleItemSchema], set[str]]:
    lookup: dict[str, BudgetUnitCostRuleItemSchema] = {}
    conflicts: set[str] = set()
    for rule in rules:
        if not rule.enabled or rule.level != level:
            continue
        if rule.room_type in lookup:
            conflicts.add(rule.room_type)
            continue
        lookup[rule.room_type] = rule
    return lookup, conflicts


def _build_breakdown_lookup(
    rules: list[BudgetWorkBreakdownRuleItemSchema],
) -> dict[str, BudgetWorkBreakdownRuleItemSchema]:
    return {r.room_type: r for r in rules}


def _build_work_items(room_id: str, room_amount: float, rule: BudgetWorkBreakdownRuleItemSchema) -> list[BudgetWorkItemSchema]:
    items: list[BudgetWorkItemSchema] = []
    running = 0.0
    keys = list(rule.weights.keys())
    for i, work_type in enumerate(keys):
        ratio = rule.weights[work_type]
        if i == len(keys) - 1:
            amount = clamp_non_negative(round(room_amount - running, 2))
        else:
            amount = clamp_non_negative(round(room_amount * ratio, 2))
            running += amount
        items.append(
            BudgetWorkItemSchema(
                room_id=room_id,
                work_type=work_type,
                ratio=ratio,
                amount=amount,
            )
        )
    return items


def _build_default_visualization(rooms: list[BudgetRoomResultItemSchema], work_distribution: dict[str, float]) -> BudgetVisualizationSchema:
    top_rooms = sorted(
        (
            BudgetTopRoomItemSchema(room_id=room.room_id, amount=room.room_amount or 0.0)
            for room in rooms
            if room.room_amount is not None
        ),
        key=lambda r: r.amount,
        reverse=True,
    )[:3]
    total_work = sum(work_distribution.values()) or 1.0
    work_items = [
        BudgetWorkDistributionItemSchema(
            work_type=work_type,
            amount=round(amount, 2),
            share=round(amount / total_work, 4),
        )
        for work_type, amount in sorted(work_distribution.items(), key=lambda x: x[1], reverse=True)
    ]
    return BudgetVisualizationSchema(top_rooms=top_rooms, work_distribution=work_items)


def _apply_deviation(
    actual_quotes: list[BudgetActualQuoteItemSchema],
    rooms: list[BudgetRoomResultItemSchema],
    total_amount: float,
    work_distribution: dict[str, float],
) -> list:
    room_amount_map = {room.room_id: room.room_amount or 0.0 for room in rooms}
    work_amount_map: dict[str, float] = defaultdict(float)
    for room in rooms:
        for item in room.work_items:
            work_amount_map[f"{room.room_id}/{item.work_type}"] += item.amount
    deviations = []
    for quote in actual_quotes:
        if quote.target_scope == "total":
            reference = total_amount
        elif quote.target_scope == "room":
            reference = room_amount_map.get(quote.target_id, 0.0)
        else:
            reference = work_amount_map.get(quote.target_id, work_distribution.get(quote.target_id, 0.0))
        deviations.append(
            compute_deviation_item(
                target_scope=quote.target_scope,
                target_id=quote.target_id,
                reference_amount=reference,
                actual_amount=quote.amount,
            )
        )
    return deviations


def estimate_budget(request: BudgetEstimateRequestSchema) -> BudgetEstimateResponseSchema:
    alias_lookup = build_alias_lookup(request.alias_map)
    rule_lookup, conflict_room_types = _build_rule_lookup(request.unit_cost_rules, request.level)
    breakdown_lookup = _build_breakdown_lookup(request.work_breakdown_rules)

    room_results: list[BudgetRoomResultItemSchema] = []
    total_amount = 0.0
    matched_count = 0
    unmatched_count = 0
    invalid_count = 0
    work_distribution: dict[str, float] = defaultdict(float)

    for room in request.rooms:
        room_result = _estimate_single_room(
            room=room,
            level=request.level,
            currency=request.currency,
            alias_lookup=alias_lookup,
            rule_lookup=rule_lookup,
            conflict_room_types=conflict_room_types,
            breakdown_lookup=breakdown_lookup,
        )
        room_results.append(room_result)
        if room_result.status == "matched" and room_result.room_amount is not None:
            matched_count += 1
            total_amount += room_result.room_amount
            for item in room_result.work_items:
                work_distribution[item.work_type] += item.amount
        elif room_result.status == "invalid_area":
            invalid_count += 1
        else:
            unmatched_count += 1

    total_amount = round(total_amount, 2)
    summary = BudgetSummarySchema(
        total_amount=total_amount,
        matched_count=matched_count,
        unmatched_count=unmatched_count,
        invalid_count=invalid_count,
    )
    visualization = _build_default_visualization(room_results, work_distribution)
    deviations = _apply_deviation(request.actual_quotes, room_results, total_amount, work_distribution)

    return BudgetEstimateResponseSchema(
        analysis_id=request.analysis_id,
        level=request.level,
        currency=request.currency,
        summary=summary,
        rooms=room_results,
        deviations=deviations,
        visualization=visualization,
    )


def _estimate_single_room(
    *,
    room: BudgetRoomInputSchema,
    level: str,
    currency: str,
    alias_lookup: dict[str, str],
    rule_lookup: dict[str, BudgetUnitCostRuleItemSchema],
    conflict_room_types: set[str],
    breakdown_lookup: dict[str, BudgetWorkBreakdownRuleItemSchema],
) -> BudgetRoomResultItemSchema:
    room_type, match_status, match_reason = match_room_type(room.name, alias_lookup)
    if room.area.value <= 0:
        return BudgetRoomResultItemSchema(
            room_id=room.room_id,
            raw_name=room.name,
            room_type=room_type,
            area=room.area,
            unit_price=None,
            room_amount=None,
            status="invalid_area",
            status_reason="invalid_area_value",
            work_items=[],
        )

    if room_type is None:
        return BudgetRoomResultItemSchema(
            room_id=room.room_id,
            raw_name=room.name,
            room_type=None,
            area=room.area,
            unit_price=None,
            room_amount=None,
            status=match_status,
            status_reason=match_reason,
            work_items=[],
        )

    if room_type in conflict_room_types:
        return BudgetRoomResultItemSchema(
            room_id=room.room_id,
            raw_name=room.name,
            room_type=room_type,
            area=room.area,
            unit_price=None,
            room_amount=None,
            status="rule_conflict",
            status_reason=f"duplicated_unit_cost_rule:{room_type}:{level}",
            work_items=[],
        )

    rule = rule_lookup.get(room_type)
    if rule is None:
        return BudgetRoomResultItemSchema(
            room_id=room.room_id,
            raw_name=room.name,
            room_type=room_type,
            area=room.area,
            unit_price=None,
            room_amount=None,
            status="unmatched",
            status_reason=f"missing_unit_cost_rule:{room_type}:{level}",
            work_items=[],
        )

    normalized_area = convert_area(room.area.value, room.area.unit, rule.area_unit)
    room_amount = clamp_non_negative(round(normalized_area * rule.unit_price, 2))
    breakdown_rule = breakdown_lookup.get(room_type)
    work_items = _build_work_items(room.room_id, room_amount, breakdown_rule) if breakdown_rule else []

    return BudgetRoomResultItemSchema(
        room_id=room.room_id,
        raw_name=room.name,
        room_type=room_type,
        area=room.area,
        unit_price=rule.unit_price,
        room_amount=room_amount,
        status="matched",
        status_reason=None,
        work_items=work_items,
    )
