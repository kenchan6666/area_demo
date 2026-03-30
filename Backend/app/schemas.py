"""Pydantic schemas for request/response - Constitution v2.1."""
from pydantic import BaseModel, Field


class RoomSchema(BaseModel):
    """Per-room output schema."""

    name: str = Field(..., description="Room name from OCR or 'Room N' fallback")
    room_index: int | None = Field(default=None, description="對應分割圖顏色的索引 (0=紅,1=藍,...)")
    area_sqft: float = Field(..., ge=0, description="Area in sq ft, 2 decimal places")
    area_ping: float = Field(..., ge=0, description="Area in 坪, 2 decimal places")
    room_layer: str | None = Field(default=None, description="main | auxiliary | unresolved")
    polygon: list[list[float]] | None = Field(
        default=None, description="[[x,y],...] coordinates for mask overlay"
    )
    # 007: 面積優先級與驗證
    area_value: float | None = Field(default=None, description="面積數值")
    area_unit: str | None = Field(default=None, description="sqft | ping | m2")
    area_source: str | None = Field(default=None, description="ocr_area | ocr_dimension | polygon | override")
    area_reliable: bool | None = Field(default=None, description="是否通過驗證")
    confidence: float | None = Field(default=None, ge=0, le=1, description="信心度 0–1")
    # 比例分配面積資訊（production）
    area: float | None = Field(default=None, description="比例分配後的面積數值")
    area_ratio: float | None = Field(default=None, description="polygon 像素面積占比")
    # production semantic layer
    semantic_size_role: str | None = Field(default=None, description="large_room_candidate|medium|small|open_area|fragment_candidate")
    semantic_role_confidence: float | None = Field(default=None, ge=0, le=1, description="語義判定信心度")
    semantic_reason: str | None = Field(default=None, description="語義判定理由")
    tier_source: str | None = Field(default=None, description="strong_closed|large_space|small_space|unresolved")
    is_main_room_candidate: bool | None = Field(default=None, description="large/medium → true")
    is_auxiliary_candidate: bool | None = Field(default=None, description="small → true")
    is_fragment_candidate: bool | None = Field(default=None, description="fragment → true")
    is_open_area_candidate: bool | None = Field(default=None, description="open_area → true")
    included_in_area_allocation: bool | None = Field(default=None, description="是否參與面積分配")
    predicted_room_type: str | None = Field(default=None, description="預留")
    predicted_room_type_confidence: float | None = Field(default=None, ge=0, le=1, description="預留")
    # 010: OCR 輔助 hint（幾何為主、名稱為輔）
    predicted_room_type_hint: str | None = Field(
        default=None,
        description="possible_master_bedroom|possible_bedroom|possible_living_dining|possible_kitchen|possible_bathroom|possible_storage|possible_corridor",
    )
    matched_room_label_text: str | None = Field(default=None, description="OCR 命中的原始文本")
    matched_room_label_language: str | None = Field(default=None, description="zh|en|none")
    seed_source: str | None = Field(default=None, description="geometric|label_centered|hybrid")


class AnalysisResultSchema(BaseModel):
    """Response schema for POST /api/analyze."""

    analysis_id: str = Field(..., description="Unique analysis ID (UUID v4) for tracing and query")
    rooms: list[RoomSchema] = Field(..., description="List of detected rooms")
    total_area_sqft: float = Field(..., ge=0, description="Total area in sq ft")
    total_area_ping: float = Field(..., ge=0, description="Total area in 坪")
    mask_base64: str = Field(..., description="Base64-encoded PNG of room boundaries overlay")
    segmentation_mask_base64: str = Field(
        ..., description="Base64-encoded PNG of filled polygon regions (for debugging)"
    )
    scale_factor: float = Field(..., ge=0, description="Pixels per ft used for conversion; 0 when mode=verify")
    scale_missing: bool = Field(default=False, description="True when scale could not be detected (004)")
    area_reliable: bool = Field(default=True, description="False when scale_missing (004)")
    mode: str = Field(default="production", description="production | verify")
    room_candidate_masks: list[str] | None = Field(
        default=None,
        description="007: mode=verify 時，房間候選 mask 的 base64 列表",
    )
    # production semantic groups
    main_rooms: list[int] | None = Field(default=None, description="rooms 索引；large/medium")
    auxiliary_spaces: list[int] | None = Field(default=None, description="rooms 索引；small")
    open_areas: list[int] | None = Field(default=None, description="rooms 索引；open_area")
    fragment_candidates: list[int] | None = Field(default=None, description="rooms 索引；fragment")
    unresolved_areas: list[int] | None = Field(default=None, description="rooms 索引；unresolved")
    total_area_input: float | None = Field(default=None, description="用戶輸入總面積")
    area_source: str | None = Field(default=None, description="proportional_from_total_area 等")
    message: str | None = Field(default=None, description="可選提示訊息")
    ocr_detected_labels: list[str] | None = Field(
        default=None,
        description="Google OCR 偵測到的所有房間標籤（供比對，不含 polygon 匹配）",
    )
