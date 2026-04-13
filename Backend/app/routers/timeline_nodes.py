"""Timeline node details router — 016-timeline-node-detail.

Endpoints:
  GET    /api/timeline/nodes/{project_id}/{item_code}/{date}
  GET    /api/timeline/nodes/{project_id}
  PUT    /api/timeline/nodes/{project_id}/{item_code}/{date}
  POST   /api/timeline/nodes/{project_id}/{item_code}/{date}/photos
  DELETE /api/timeline/nodes/{project_id}/{item_code}/{date}/photos/{photo_id}
"""
from __future__ import annotations

import logging
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, status

from app.core.config import get_timeline_uploads_dir
from app.middleware.auth_deps import get_current_user
from app.models.timeline_node_models import (
    NodeListResponse,
    TimelineNodeDetail,
    UpdateNodeDetailRequest,
    UploadPhotoResponse,
)
from app.services import timeline_node_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/timeline/nodes", tags=["timeline-nodes"])

_ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
_MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
_MAX_PHOTOS = 20
_EXT_MAP = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}


def _uploads_dir() -> Path:
    d = get_timeline_uploads_dir()
    d.mkdir(parents=True, exist_ok=True)
    return d


@router.get("/{project_id}/{item_code}/{date}", response_model=TimelineNodeDetail)
async def get_node_detail(
    project_id: str,
    item_code: str,
    date: str,
    _: dict = Depends(get_current_user),
) -> TimelineNodeDetail:
    try:
        doc = timeline_node_store.get_node_detail(project_id, item_code, date)
    except Exception as exc:
        logger.exception("get_node_detail failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return TimelineNodeDetail.model_validate(doc)


@router.get("/{project_id}", response_model=NodeListResponse)
async def list_project_nodes(
    project_id: str,
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    _: dict = Depends(get_current_user),
) -> NodeListResponse:
    try:
        nodes = timeline_node_store.list_project_nodes(project_id, date_from, date_to)
    except Exception as exc:
        logger.exception("list_project_nodes failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    validated = [TimelineNodeDetail.model_validate(n) for n in nodes]
    return NodeListResponse(nodes=validated, count=len(validated))


@router.put("/{project_id}/{item_code}/{date}", response_model=TimelineNodeDetail)
async def upsert_node_detail(
    project_id: str,
    item_code: str,
    date: str,
    payload: UpdateNodeDetailRequest,
    _: dict = Depends(get_current_user),
) -> TimelineNodeDetail:
    try:
        doc = timeline_node_store.upsert_node_detail(
            project_id, item_code, date, payload.model_dump(exclude_none=False)
        )
    except Exception as exc:
        logger.exception("upsert_node_detail failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return TimelineNodeDetail.model_validate(doc)


@router.post(
    "/{project_id}/{item_code}/{date}/photos",
    response_model=UploadPhotoResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_photo(
    project_id: str,
    item_code: str,
    date: str,
    file: UploadFile,
    _: dict = Depends(get_current_user),
) -> UploadPhotoResponse:
    if file.content_type not in _ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"不支持的文件类型：{file.content_type}，仅接受 JPEG/PNG/WebP",
        )
    file_bytes = await file.read()
    if len(file_bytes) > _MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="文件超过 10MB 上限")

    existing = timeline_node_store.get_node_detail(project_id, item_code, date)
    if len(existing.get("completion_photos", [])) >= _MAX_PHOTOS:
        raise HTTPException(
            status_code=422, detail=f"每个节点最多 {_MAX_PHOTOS} 张照片"
        )

    ext = _EXT_MAP[file.content_type]  # type: ignore[index]
    try:
        result = timeline_node_store.add_photo(
            project_id, item_code, date, file_bytes, ext, _uploads_dir()
        )
    except Exception as exc:
        logger.exception("add_photo failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return UploadPhotoResponse.model_validate(result)


@router.delete(
    "/{project_id}/{item_code}/{date}/photos/{photo_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_model=None,
)
async def delete_photo(
    project_id: str,
    item_code: str,
    date: str,
    photo_id: str,
    _: dict = Depends(get_current_user),
) -> None:
    try:
        found = timeline_node_store.remove_photo(
            project_id, item_code, date, photo_id, _uploads_dir()
        )
    except Exception as exc:
        logger.exception("remove_photo failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    if not found:
        raise HTTPException(status_code=404, detail="照片不存在")
