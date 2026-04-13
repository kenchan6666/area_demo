"""Records router for 015-user-auth-records.

Endpoints:
  POST   /api/records/area
  GET    /api/records/area
  GET    /api/records/area/{record_id}
  POST   /api/records/quote
  GET    /api/records/quote
  GET    /api/records/quote/{record_id}
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from app.middleware.auth_deps import get_current_user
from app.models.auth_models import AreaRecordCreate, QuoteRecordCreate
from app.services import records_store


class SyncAreaRoomsPayload(BaseModel):
    rooms: list
    total_area_sqft: float = 0.0
    total_area_ping: float = 0.0

router = APIRouter(prefix="/api/records", tags=["records"])


# ---------------------------------------------------------------------------
# Area records
# ---------------------------------------------------------------------------


@router.post("/area", status_code=status.HTTP_201_CREATED)
async def save_area_record(
    payload: AreaRecordCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    data = payload.model_dump()
    record = records_store.save_area_record(current_user["id"], data)
    return record


@router.get("/area")
async def list_area_records(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> dict:
    records = records_store.list_area_records(current_user["id"], limit=limit, offset=offset)
    return {"records": records, "count": len(records)}


@router.get("/area/{record_id}")
async def get_area_record(
    record_id: str,
    current_user: dict = Depends(get_current_user),
) -> dict:
    record = records_store.get_area_record(record_id, current_user["id"])
    if not record:
        raise HTTPException(status_code=404, detail="记录不存在")
    return record


@router.get("/area/{record_id}/restore")
async def restore_area_record(
    record_id: str,
    current_user: dict = Depends(get_current_user),
) -> dict:
    """Return enough data to reconstruct the AnalyzeResponse on the frontend."""
    record = records_store.get_area_record(record_id, current_user["id"])
    if not record:
        raise HTTPException(status_code=404, detail="记录不存在")
    return {
        "analysis_id": record.get("analysis_id"),
        "rooms": record.get("rooms", []),
        "original_image_base64": record.get("original_image_base64"),
        "image_width": record.get("image_width"),
        "image_height": record.get("image_height"),
        "total_area_sqft": record.get("total_area_sqft", 0),
        "total_area_ping": record.get("total_area_ping", 0),
        "total_area_input": record.get("total_area_input"),
        "unit": record.get("unit", "sqft"),
        "floor_plan_filename": record.get("floor_plan_filename"),
    }


@router.patch("/area/{analysis_id}/sync", status_code=status.HTTP_204_NO_CONTENT, response_model=None)
async def sync_area_record(
    analysis_id: str,
    payload: SyncAreaRoomsPayload,
    current_user: dict = Depends(get_current_user),
) -> None:
    """Sync user-edited rooms back to the MongoDB area_record for this analysis_id.

    Called by the frontend after vector edits, room additions, or room deletions.
    Returns 204 on success; 404 if no record exists for this user + analysis_id.
    """
    updated = records_store.sync_area_record_rooms(
        user_id=current_user["id"],
        analysis_id=analysis_id,
        rooms=payload.rooms,
        total_area_sqft=payload.total_area_sqft,
        total_area_ping=payload.total_area_ping,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="未找到对应的面积记录")


# ---------------------------------------------------------------------------
# Quote records
# ---------------------------------------------------------------------------


@router.post("/quote", status_code=status.HTTP_201_CREATED)
async def save_quote_record(
    payload: QuoteRecordCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    data = payload.model_dump()
    record = records_store.save_quote_record(current_user["id"], data)
    return record


@router.get("/quote")
async def list_quote_records(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: dict = Depends(get_current_user),
) -> dict:
    records = records_store.list_quote_records(current_user["id"], limit=limit, offset=offset)
    return {"records": records, "count": len(records)}


@router.get("/quote/{record_id}")
async def get_quote_record(
    record_id: str,
    current_user: dict = Depends(get_current_user),
) -> dict:
    record = records_store.get_quote_record(record_id, current_user["id"])
    if not record:
        raise HTTPException(status_code=404, detail="记录不存在")
    return record
