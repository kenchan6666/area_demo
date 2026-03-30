"""Budget router - estimate room/work level budget."""

from __future__ import annotations

import json
import logging
from functools import lru_cache
from pathlib import Path

from fastapi import APIRouter, HTTPException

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
def estimate_budget_route(payload: BudgetEstimateRequestSchema) -> BudgetEstimateResponseSchema:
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
    return result
