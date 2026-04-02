"""Pydantic schemas for request/response - Constitution v2.1."""
from typing import Any, Literal

from pydantic import BaseModel, Field


class WallSegmentSchema(BaseModel):
    """A single wall segment on a room boundary (FR-005, FR-P12)."""

    segment_id: str = Field(..., description="Globally unique segment key (stable hash of sorted endpoints)")
    length_real: float = Field(..., ge=0, description="True length in the calibrated unit")
    length_unit: str = Field(..., description="sqft | ping | m2")
    coords_start: list[float] = Field(..., min_length=2, max_length=2, description="[x, y] start point (pixels)")
    coords_end: list[float] = Field(..., min_length=2, max_length=2, description="[x, y] end point (pixels)")
    is_shared: bool = Field(default=False, description="True if this segment borders an adjacent room")
    neighbor_room_id: str | None = Field(default=None, description="Adjacent room's room_index as string (if shared)")
    neighbor_room_name: str | None = Field(default=None, description="Adjacent room's OCR name (if shared)")


class RoomMeasurementsSchema(BaseModel):
    """Per-room measurement results (FR-P12, FR-005)."""

    area_real: float | None = Field(default=None, ge=0, description="Room area in calibrated unit")
    area_unit: str | None = Field(default=None, description="sqft | ping | m2")
    wall_segments: list[WallSegmentSchema] = Field(
        default_factory=list,
        description="Wall segments of this room's boundary; shared segments include neighbor metadata",
    )


class VectorRegionSchema(BaseModel):
    """Simplified polygon vector representation for this room (FR-002, FR-004, Phase 6)."""

    type: str = Field(default="polygon", description="Always 'polygon' for now; 'arc_polygon' in future")
    coordinates: list[list[float]] = Field(
        ...,
        description="Simplified [[x,y],...] vertices (Douglas-Peucker), clockwise, last point == first",
    )
    simplification_tolerance: float | None = Field(
        default=None, description="Douglas-Peucker tolerance used for simplification (pixels)"
    )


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
    # v1.1 Phase 6: vector boundary (FR-002, FR-004)
    vector_region: VectorRegionSchema | None = Field(
        default=None,
        description="Simplified polygon vector for this room (Phase 6); None until Phase 6 is enabled",
    )
    # v1.1 Phase 7: wall segment lengths & shared wall metadata (FR-005, FR-P12)
    measurements: RoomMeasurementsSchema | None = Field(
        default=None,
        description="Wall segment lengths and area in calibrated unit (Phase 7); None until Phase 7 is enabled",
    )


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
    analysis_version: str | None = Field(default=None, description="分析版本標識（如 v1.1）")
    # Image dimensions — required for accurate SVG overlay alignment in the frontend
    image_width: int | None = Field(default=None, description="原始（縮放後）圖像寬度（像素）")
    image_height: int | None = Field(default=None, description="原始（縮放後）圖像高度（像素）")
    door_closure_meta: dict | None = Field(default=None, description="關門策略與命中統計")
    postfix_polygon_meta: dict | None = Field(default=None, description="polygon 後處理關門資訊（主路徑）")
    closed_wall_mask_meta: dict | None = Field(default=None, description="是否套用 closed_wall_mask")
    closed_wall_mask_base64: str | None = Field(default=None, description="關門後牆體遮罩（灰階 PNG base64）")
    door_closure_overlay_base64: str | None = Field(
        default=None,
        description="關門可視化疊圖（門框+補牆區域，灰階 PNG base64）",
    )


class AnalyzeRequestValidation(BaseModel):
    """Validate v1.1 required input for production mode."""

    total_area: float = Field(..., gt=0, description="使用者提交總建築面積（必填）")
    unit: Literal["sqft", "ping", "m2"] = Field(..., description="面積單位（必填）")


class BudgetAreaInputSchema(BaseModel):
    value: float = Field(..., description="Room area value")
    unit: Literal["sqft", "ping", "m2"] = Field(..., description="Room area unit")


class BudgetRoomInputSchema(BaseModel):
    room_id: str = Field(..., description="Room identifier")
    name: str = Field(..., description="OCR/room display name")
    area: BudgetAreaInputSchema


class BudgetAliasMapItemSchema(BaseModel):
    alias: str = Field(..., description="Alias text from OCR or naming dictionary")
    room_type: str = Field(..., description="Mapped room type")


class BudgetUnitCostRuleItemSchema(BaseModel):
    room_type: str
    level: Literal["low", "medium", "high"]
    unit_price: float = Field(..., gt=0)
    currency: str = Field(default="HKD")
    area_unit: Literal["sqft", "ping", "m2"] = Field(default="sqft")
    enabled: bool = Field(default=True)


class BudgetWorkBreakdownRuleItemSchema(BaseModel):
    room_type: str
    weights: dict[Literal["demolition", "mep", "masonry", "painting", "carpentry"], float]


class BudgetActualQuoteItemSchema(BaseModel):
    target_scope: Literal["total", "room", "work"]
    target_id: str
    amount: float = Field(..., ge=0)


class BudgetEstimateRequestSchema(BaseModel):
    analysis_id: str
    level: Literal["low", "medium", "high"] = Field(default="medium")
    currency: str = Field(default="HKD")
    reference_mode: str = Field(default="unit_cost_table")
    rooms: list[BudgetRoomInputSchema]
    alias_map: list[BudgetAliasMapItemSchema] = Field(default_factory=list)
    unit_cost_rules: list[BudgetUnitCostRuleItemSchema] = Field(default_factory=list)
    work_breakdown_rules: list[BudgetWorkBreakdownRuleItemSchema] = Field(default_factory=list)
    actual_quotes: list[BudgetActualQuoteItemSchema] = Field(default_factory=list)


class BudgetWorkItemSchema(BaseModel):
    room_id: str
    work_type: Literal["demolition", "mep", "masonry", "painting", "carpentry"]
    ratio: float = Field(..., ge=0, le=1)
    amount: float = Field(..., ge=0)


class BudgetRoomResultItemSchema(BaseModel):
    room_id: str
    raw_name: str
    room_type: str | None = None
    area: BudgetAreaInputSchema
    unit_price: float | None = None
    room_amount: float | None = None
    status: Literal["matched", "unmatched", "invalid_area", "rule_conflict"]
    status_reason: str | None = None
    work_items: list[BudgetWorkItemSchema] = Field(default_factory=list)


class BudgetSummarySchema(BaseModel):
    total_amount: float = Field(..., ge=0)
    matched_count: int = Field(..., ge=0)
    unmatched_count: int = Field(..., ge=0)
    invalid_count: int = Field(..., ge=0)


class BudgetDeviationItemSchema(BaseModel):
    target_scope: Literal["total", "room", "work"]
    target_id: str
    reference_amount: float = Field(..., ge=0)
    actual_amount: float = Field(..., ge=0)
    deviation_rate: float = Field(..., ge=0)
    band: Literal["normal", "warning", "alert"]
    message: str


class BudgetTopRoomItemSchema(BaseModel):
    room_id: str
    amount: float = Field(..., ge=0)


class BudgetWorkDistributionItemSchema(BaseModel):
    work_type: str
    amount: float = Field(..., ge=0)
    share: float = Field(..., ge=0, le=1)


class BudgetVisualizationSchema(BaseModel):
    top_rooms: list[BudgetTopRoomItemSchema] = Field(default_factory=list)
    work_distribution: list[BudgetWorkDistributionItemSchema] = Field(default_factory=list)


class BudgetEstimateResponseSchema(BaseModel):
    analysis_id: str
    level: Literal["low", "medium", "high"]
    currency: str
    summary: BudgetSummarySchema
    rooms: list[BudgetRoomResultItemSchema]
    deviations: list[BudgetDeviationItemSchema] = Field(default_factory=list)
    visualization: BudgetVisualizationSchema


class BudgetDefaultsSchema(BaseModel):
    alias_map: list[BudgetAliasMapItemSchema]
    unit_cost_rules: list[BudgetUnitCostRuleItemSchema]
    work_breakdown_rules: list[BudgetWorkBreakdownRuleItemSchema]


class BudgetDefaultsFileSchema(BaseModel):
    alias_map: list[dict[str, Any]]
    unit_cost_rules: list[dict[str, Any]]
    work_breakdown_rules: list[dict[str, Any]]


class ProgressWorkItemSchema(BaseModel):
    room_id: str = Field(..., description="Room identifier")
    room_name: str = Field(..., description="Display name of room")
    work_type: Literal["hacking", "mep", "masonry", "painting", "carpentry"] = Field(
        ..., description="Progress work type"
    )
    done: bool = Field(default=False, description="Whether work item is completed")


class ProgressAnalysisSnapshotSchema(BaseModel):
    analysis_id: str = Field(..., description="Analysis identifier")
    rooms: list[RoomSchema] = Field(default_factory=list, description="Room list snapshot")
    total_area_sqft: float = Field(default=0, ge=0)
    total_area_ping: float = Field(default=0, ge=0)
    total_area_input: float | None = Field(default=None, ge=0)
    mask_base64: str | None = Field(default=None, description="Boundary overlay base64")
    segmentation_mask_base64: str | None = Field(default=None, description="Segmentation overlay base64")
    closed_wall_mask_base64: str | None = Field(default=None, description="Closed wall overlay base64")
    door_closure_overlay_base64: str | None = Field(default=None, description="Door closure overlay base64")
    original_image_base64: str | None = Field(default=None, description="Original uploaded image base64")
    ocr_detected_labels: list[str] | None = Field(default=None)
    mode: str = Field(default="production")
    analysis_version: str | None = Field(default=None)
    message: str | None = Field(default=None)


class ProgressStateSchema(BaseModel):
    analysis_id: str = Field(..., description="Linked analysis id")
    items: list[ProgressWorkItemSchema] = Field(default_factory=list, description="Room work progress rows")
    analysis_snapshot: ProgressAnalysisSnapshotSchema | None = Field(
        default=None, description="Persisted analysis snapshot for rendering"
    )
    updated_at: str | None = Field(default=None, description="ISO timestamp for latest update")
