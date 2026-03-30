from app.schemas import BudgetAreaInputSchema, BudgetEstimateRequestSchema, BudgetRoomInputSchema
from app.services.budget.estimator import estimate_budget


def test_work_breakdown_sum_equals_room_amount() -> None:
    payload = BudgetEstimateRequestSchema(
        analysis_id="a2",
        level="medium",
        currency="HKD",
        reference_mode="unit_cost_table",
        rooms=[
            BudgetRoomInputSchema(
                room_id="r1",
                name="厨房",
                area=BudgetAreaInputSchema(value=40, unit="sqft"),
            )
        ],
        alias_map=[{"alias": "厨房", "room_type": "kitchen"}],
        unit_cost_rules=[
            {
                "room_type": "kitchen",
                "level": "medium",
                "unit_price": 500,
                "currency": "HKD",
                "area_unit": "sqft",
                "enabled": True,
            }
        ],
        work_breakdown_rules=[
            {
                "room_type": "kitchen",
                "weights": {
                    "demolition": 0.1,
                    "mep": 0.2,
                    "masonry": 0.3,
                    "painting": 0.1,
                    "carpentry": 0.3,
                },
            }
        ],
        actual_quotes=[],
    )
    result = estimate_budget(payload)
    room = result.rooms[0]
    assert room.room_amount == 20000.0
    assert len(room.work_items) == 5
    assert round(sum(item.amount for item in room.work_items), 2) == room.room_amount
