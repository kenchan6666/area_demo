from app.schemas import BudgetAreaInputSchema, BudgetEstimateRequestSchema, BudgetRoomInputSchema
from app.services.budget.estimator import estimate_budget


def test_estimate_budget_returns_room_and_total_amount() -> None:
    payload = BudgetEstimateRequestSchema(
        analysis_id="a1",
        level="medium",
        currency="HKD",
        reference_mode="unit_cost_table",
        rooms=[
            BudgetRoomInputSchema(
                room_id="r1",
                name="厨房",
                area=BudgetAreaInputSchema(value=40, unit="sqft"),
            ),
            BudgetRoomInputSchema(
                room_id="r2",
                name="客厅",
                area=BudgetAreaInputSchema(value=100, unit="sqft"),
            ),
        ],
        alias_map=[
            {"alias": "厨房", "room_type": "kitchen"},
            {"alias": "客厅", "room_type": "living_dining"},
        ],
        unit_cost_rules=[
            {
                "room_type": "kitchen",
                "level": "medium",
                "unit_price": 500,
                "currency": "HKD",
                "area_unit": "sqft",
                "enabled": True,
            },
            {
                "room_type": "living_dining",
                "level": "medium",
                "unit_price": 300,
                "currency": "HKD",
                "area_unit": "sqft",
                "enabled": True,
            },
        ],
        work_breakdown_rules=[],
        actual_quotes=[],
    )

    result = estimate_budget(payload)
    assert result.summary.total_amount == 50000.0
    assert result.summary.matched_count == 2
    assert result.rooms[0].room_amount == 20000.0
    assert result.rooms[1].room_amount == 30000.0
