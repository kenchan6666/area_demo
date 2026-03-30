"""Deviation scoring and messaging for budget results."""

from __future__ import annotations

from app.schemas import BudgetDeviationItemSchema


def classify_deviation(deviation_rate_abs: float) -> str:
    if deviation_rate_abs <= 0.30:
        return "normal"
    if deviation_rate_abs <= 0.50:
        return "warning"
    return "alert"


def build_deviation_message(band: str) -> str:
    if band == "normal":
        return "报价在合理范围内"
    if band == "warning":
        return "报价偏离较明显，建议复核"
    return "报价偏离严重，建议重点核查"


def compute_deviation_item(
    *,
    target_scope: str,
    target_id: str,
    reference_amount: float,
    actual_amount: float,
) -> BudgetDeviationItemSchema:
    if reference_amount <= 0:
        deviation_rate = 1.0 if actual_amount > 0 else 0.0
    else:
        deviation_rate = (actual_amount - reference_amount) / reference_amount
    deviation_abs = abs(deviation_rate)
    band = classify_deviation(deviation_abs)
    return BudgetDeviationItemSchema(
        target_scope=target_scope,
        target_id=target_id,
        reference_amount=round(reference_amount, 2),
        actual_amount=round(actual_amount, 2),
        deviation_rate=round(deviation_abs, 4),
        band=band,
        message=build_deviation_message(band),
    )
