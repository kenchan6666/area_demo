"""Budget router - estimate room/work level budget."""

from __future__ import annotations

import asyncio
import json
import logging
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException

from app.middleware.auth_deps import get_optional_user
from app.schemas import (
    BudgetDefaultsFileSchema,
    BudgetDefaultsSchema,
    BudgetEstimateRequestSchema,
    BudgetEstimateResponseSchema,
)
from app.services.budget import estimate_budget

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/budget", tags=["budget"])


@lru_cache(maxsize=1)
def _load_default_rules() -> BudgetDefaultsSchema:
    default_path = Path(__file__).resolve().parents[1] / "services" / "budget" / "default_rules.json"
    raw_text = default_path.read_text(encoding="utf-8")
    parsed = BudgetDefaultsFileSchema.model_validate(json.loads(raw_text))
    return BudgetDefaultsSchema(
        alias_map=parsed.alias_map,
        unit_cost_rules=parsed.unit_cost_rules,
        work_breakdown_rules=parsed.work_breakdown_rules,
    )


@router.get("/defaults", response_model=BudgetDefaultsSchema)
def get_budget_defaults() -> BudgetDefaultsSchema:
    """Expose system default budgeting rules to clients."""
    return _load_default_rules()


@router.post("/estimate", response_model=BudgetEstimateResponseSchema)
async def estimate_budget_route(
    payload: BudgetEstimateRequestSchema,
    current_user: dict | None = Depends(get_optional_user),
) -> BudgetEstimateResponseSchema:
    """Generate room-based budget result from analysis payload."""
    if not payload.rooms:
        raise HTTPException(status_code=422, detail="rooms must not be empty")

    defaults = _load_default_rules()
    request = payload.model_copy(
        update={
            "alias_map": payload.alias_map or defaults.alias_map,
            "unit_cost_rules": payload.unit_cost_rules or defaults.unit_cost_rules,
            "work_breakdown_rules": payload.work_breakdown_rules or defaults.work_breakdown_rules,
        }
    )
    try:
        result = estimate_budget(request)
    except ValueError as exc:
        logger.warning("budget estimate validation failed: %s", exc)
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:  # pragma: no cover - safety net for runtime issues
        logger.exception("budget estimate failed")
        raise HTTPException(status_code=500, detail=f"budget estimate failed: {exc}") from exc

    if current_user:
        async def _save_quote():
            try:
                from app.services.records_store import save_quote_record
                result_dump = result.model_dump() if hasattr(result, "model_dump") else {}
                rooms_data = result_dump.get("rooms", []) or []
                line_items = []
                for room in rooms_data:
                    room_name = room.get("name", "Unknown")
                    for item in room.get("line_items", []):
                        line_items.append({
                            "room_name": room_name,
                            "category": item.get("category", ""),
                            "unit": item.get("unit", "m²"),
                            "quantity": max(float(item.get("quantity", 1)), 0.01),
                            "unit_cost_low": float(item.get("unit_cost_low", 0)),
                            "unit_cost_high": float(item.get("unit_cost_high", 0)),
                            "subtotal_low": float(item.get("subtotal_low", 0)),
                            "subtotal_high": float(item.get("subtotal_high", 0)),
                        })
                if not line_items:
                    return
                total_low = float(result_dump.get("total_low", 0))
                total_high = float(result_dump.get("total_high", 0))
                if total_low <= 0:
                    return
                save_quote_record(current_user["id"], {
                    "total_low": total_low,
                    "total_high": total_high,
                    "line_items": line_items,
                })
            except Exception as _e:
                logger.warning("quote record auto-save failed: %s", _e)
        asyncio.create_task(_save_quote())

    return result
