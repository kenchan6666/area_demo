"""Progress tracking router - persistent room work checklist."""

from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException

from app.schemas import ProgressStateSchema
from app.services.progress_store import get_latest_progress_state, get_progress_state, upsert_progress_state

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/progress", tags=["progress"])


@router.get("/latest", response_model=ProgressStateSchema | None)
def get_latest_progress() -> ProgressStateSchema | None:
    """Load latest persisted progress state across all analysis ids."""
    try:
        found = get_latest_progress_state()
    except Exception as exc:  # pragma: no cover
        logger.exception("progress latest get failed")
        raise HTTPException(status_code=500, detail=f"progress latest get failed: {exc}") from exc
    if not found:
        return None
    return ProgressStateSchema.model_validate(found)


@router.get("/{analysis_id}", response_model=ProgressStateSchema)
def get_progress(analysis_id: str) -> ProgressStateSchema:
    """Load persisted progress rows for an analysis id."""
    try:
        found = get_progress_state(analysis_id)
    except Exception as exc:  # pragma: no cover
        logger.exception("progress get failed")
        raise HTTPException(status_code=500, detail=f"progress get failed: {exc}") from exc
    if not found:
        return ProgressStateSchema(analysis_id=analysis_id, items=[])
    return ProgressStateSchema.model_validate(found)


@router.put("/{analysis_id}", response_model=ProgressStateSchema)
def save_progress(analysis_id: str, payload: ProgressStateSchema) -> ProgressStateSchema:
    """Persist full progress payload for an analysis id."""
    if payload.analysis_id != analysis_id:
        raise HTTPException(status_code=422, detail="analysis_id in path and payload must match")
    try:
        saved = upsert_progress_state(payload.model_dump())
    except Exception as exc:  # pragma: no cover
        logger.exception("progress save failed")
        raise HTTPException(status_code=500, detail=f"progress save failed: {exc}") from exc
    return ProgressStateSchema.model_validate(saved)
