"""Analysis query router - GET /api/analysis/{id}, GET /api/analysis/config."""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException

from app.core.config import get_analysis_records_dir, get_logs_dir
from app.services.analysis import get_by_id

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/analysis", tags=["analysis"])


@router.get("/config")
def get_analysis_config() -> dict:
    """Return records_dir and logs_dir absolute paths for user reference (FR-009)."""
    records = get_analysis_records_dir()
    logs = get_logs_dir()
    return {
        "records_dir": str(records.resolve()),
        "logs_dir": str(logs.resolve()),
    }


@router.get("/{analysis_id}")
def get_analysis_by_id(analysis_id: str) -> dict:
    """
    Query persisted analysis result by analysis_id.
    Returns 404 if not found or expired (FR-004).
    """
    result = get_by_id(analysis_id)
    if result is None:
        raise HTTPException(status_code=404, detail="分析記錄不存在或已過期")
    return result
