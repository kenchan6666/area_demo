"""Analysis query router - GET /api/analysis/{id}, GET /api/analysis/config,
PATCH /api/analysis/{id}/vector (persist user-edited vector_region)."""
from __future__ import annotations

import logging
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core.config import get_analysis_records_dir, get_logs_dir
from app.services.analysis import get_by_id
from app.services.analysis.storage import save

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


class VectorPatchBody(BaseModel):
    room_index: int
    vector_region: dict[str, Any]
    measurements: dict[str, Any] | None = None


@router.patch("/{analysis_id}/vector")
def patch_vector_region(analysis_id: str, body: VectorPatchBody) -> dict:
    """
    Persist user-edited vector_region (and optionally measurements) for a specific room.
    Called by frontend after user confirms a drag-edit operation.
    """
    record = get_by_id(analysis_id)
    if record is None:
        raise HTTPException(status_code=404, detail="分析記錄不存在或已過期")

    updated = False
    for room in record.get("rooms", []):
        idx = room.get("room_index")
        if idx == body.room_index:
            room["vector_region"] = body.vector_region
            if body.measurements is not None:
                room["measurements"] = body.measurements
            updated = True
            break

    if not updated:
        raise HTTPException(
            status_code=404,
            detail=f"room_index={body.room_index} 在该分析记录中不存在",
        )

    try:
        save(analysis_id, record)
        logger.info("analysis patch_vector: saved room_index=%d for %s", body.room_index, analysis_id)
    except Exception as exc:
        logger.error("analysis patch_vector: save failed: %s", exc)
        raise HTTPException(status_code=500, detail="保存失败，请稍后重试") from exc

    return {"ok": True, "analysis_id": analysis_id, "room_index": body.room_index}
