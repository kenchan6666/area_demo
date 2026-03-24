"""Models router - GET /api/models 列出可用分割模型."""
from __future__ import annotations

from fastapi import APIRouter

router = APIRouter(prefix="/api", tags=["models"])


@router.get("/models")
def list_models():
    """
    僅保留 unified 主流程模型資訊。
    """
    return {
        "pipeline": [
            {"id": "unified_main", "label": "Unified Main Pipeline", "legacy": False},
        ],
    }
