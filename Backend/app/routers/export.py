"""Export router - GET /api/export/{analysis_id} for structured result download.

FR-P13: v1.1 must deliver at least one of CSV or JSON export as an additive
action on the results page, not a prerequisite to viewing results.
"""
from __future__ import annotations

import csv
import io
import json
import logging

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import JSONResponse, StreamingResponse

from app.services.analysis import get_by_id

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["export"])


def _rooms_to_csv_stream(rooms: list[dict], meta: dict) -> io.StringIO:
    """Convert rooms list to CSV string stream."""
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "room_index", "name", "area_sqft", "area_ping", "area_ratio",
        "area_reliable", "room_layer", "semantic_size_role",
        "vector_region_coords", "wall_segment_count",
    ])
    for i, room in enumerate(rooms):
        # wall_segments: count from measurements if present
        measurements = room.get("measurements") or {}
        wall_segs = measurements.get("wall_segments") or []
        # vector_region coords as JSON string (compact)
        vr = room.get("vector_region") or {}
        coords_str = json.dumps(vr.get("coordinates", []), separators=(",", ":")) if vr else ""
        writer.writerow([
            room.get("room_index", i),
            room.get("name", ""),
            round(float(room.get("area_sqft") or 0.0), 3),
            round(float(room.get("area_ping") or 0.0), 3),
            round(float(room.get("area_ratio") or 0.0), 5),
            room.get("area_reliable", True),
            room.get("room_layer", ""),
            room.get("semantic_size_role", ""),
            coords_str,
            len(wall_segs),
        ])
    return buf


def _build_export_json(record: dict) -> dict:
    """Build a clean export-focused JSON payload from a stored analysis record."""
    rooms = record.get("rooms") or []
    export_rooms = []
    for room in rooms:
        measurements = room.get("measurements") or {}
        vr = room.get("vector_region") or {}
        export_rooms.append({
            "room_index": room.get("room_index"),
            "name": room.get("name", ""),
            "area_sqft": round(float(room.get("area_sqft") or 0.0), 3),
            "area_ping": round(float(room.get("area_ping") or 0.0), 3),
            "area_ratio": round(float(room.get("area_ratio") or 0.0), 5),
            "area_reliable": room.get("area_reliable"),
            "room_layer": room.get("room_layer"),
            "semantic_size_role": room.get("semantic_size_role"),
            "vector_region": vr if vr else None,
            "measurements": {
                "area_real": measurements.get("area_real"),
                "area_unit": measurements.get("area_unit"),
                "wall_segments": measurements.get("wall_segments") or [],
            },
        })

    return {
        "analysis_id": record.get("analysis_id"),
        "analysis_version": record.get("analysis_version", "v1.1"),
        "timestamp": record.get("timestamp"),
        "total_area_input": record.get("total_area_input"),
        "total_area_sqft": record.get("total_area_sqft"),
        "total_area_ping": record.get("total_area_ping"),
        "area_source": record.get("area_source"),
        "door_closure_meta": record.get("door_closure_meta"),
        "postfix_polygon_meta": {
            k: v for k, v in (record.get("postfix_polygon_meta") or {}).items()
            if k not in ("door_closure_overlay_mask",)
        } if record.get("postfix_polygon_meta") else None,
        "rooms": export_rooms,
        "ocr_detected_labels": record.get("ocr_detected_labels"),
    }


@router.get("/export/{analysis_id}")
async def export_analysis(
    analysis_id: str,
    fmt: str = Query(default="json", pattern="^(json|csv)$"),
):
    """
    Export a previously stored analysis result as JSON or CSV.

    FR-P13: At least JSON export is provided in v1.1.
    This endpoint is an additive action on the results page, not a gating step.

    Args:
        analysis_id: UUID returned by POST /api/analyze
        fmt: "json" (default) or "csv"
    """
    record = get_by_id(analysis_id)
    if record is None:
        raise HTTPException(
            status_code=404,
            detail=f"Analysis {analysis_id!r} not found or has expired.",
        )

    if fmt == "csv":
        rooms = record.get("rooms") or []
        meta = {
            "analysis_id": record.get("analysis_id"),
            "total_area_sqft": record.get("total_area_sqft"),
        }
        csv_stream = _rooms_to_csv_stream(rooms, meta)
        csv_content = csv_stream.getvalue()
        safe_id = analysis_id[:8]
        return StreamingResponse(
            content=iter([csv_content]),
            media_type="text/csv",
            headers={
                "Content-Disposition": f'attachment; filename="analysis_{safe_id}.csv"',
                "Content-Length": str(len(csv_content.encode("utf-8"))),
            },
        )

    # Default: JSON export
    payload = _build_export_json(record)
    safe_id = analysis_id[:8]
    json_str = json.dumps(payload, ensure_ascii=False, indent=2)
    return StreamingResponse(
        content=iter([json_str]),
        media_type="application/json",
        headers={
            "Content-Disposition": f'attachment; filename="analysis_{safe_id}.json"',
            "Content-Length": str(len(json_str.encode("utf-8"))),
        },
    )
