"""Structured analysis log - 002-drawing-analysis-log. Writes per-analysis JSON log to records_dir/logs/."""
from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from typing import Any

from app.core.config import get_logs_dir

logger = logging.getLogger(__name__)


def create_log_entry(
    analysis_id: str,
    stages: dict[str, float],
    input_summary: dict[str, Any],
    total_duration_ms: float,
    status: str,
    error_type: str | None = None,
    error_stage: str | None = None,
    *,
    requested_model_type: str | None = None,
    requested_model_id: str | None = None,
    actual_segmenter: str | None = None,
    proposal_boxes_count: int | None = None,
    raw_masks_count: int | None = None,
    polygons_count: int | None = None,
    used_whole_image_proposal: bool | None = None,
    used_scale_override: bool | None = None,
    scale_missing: bool | None = None,
    fallback_taken: bool | None = None,
    mode: str | None = None,
    filtered_masks_count: int | None = None,
    deduplicated_masks_count: int | None = None,
    final_masks_count: int | None = None,
    inference_time_ms: float | None = None,
    pipeline_route: str | None = None,
    main_masks_count: int | None = None,
    room_candidates_count: int | None = None,
    room_candidates_before_validation: int | None = None,
    valid_rooms_count: int | None = None,
    dropped_room_candidates_count: int | None = None,
    dropped_reasons: dict | None = None,
    ocr_executed_room_count: int | None = None,
    area_executed_room_count: int | None = None,
    area_source_summary: dict | None = None,
    structure_bbox_used: list | None = None,
    structure_bbox_fallback: bool | None = None,
    resize_scale: float | None = None,
    original_override: float | None = None,
    adjusted_override: float | None = None,
    structure_bbox_source: str | None = None,
    ignored_border_components_count: int | None = None,
    fallback_to_full_image: bool | None = None,
    floorplan_type: str | None = None,
    classifier_features: dict | None = None,
    strong_closed_rooms_count: int | None = None,
    large_space_candidates_count: int | None = None,
    small_space_candidates_count: int | None = None,
    high_confidence_rooms_count: int | None = None,
    low_confidence_rooms_count: int | None = None,
    unresolved_area_count: int | None = None,
    unresolved_reinterpreted_count: int | None = None,
    dropped_count_by_reason: dict | None = None,
    splitter_strategy_used: str | None = None,
    filled_room_count: int | None = None,
    fill_growth_pixels: int | None = None,
    fill_stopped_by_wall_count: int | None = None,
    fill_stopped_by_neighbour_count: int | None = None,
    door_closing_strength: int | None = None,
    text_suppression_enabled: bool | None = None,
    ocr_names_matched_count: int | None = None,
    semantic_size_role_counts: dict | None = None,
    fragment_candidate_count: int | None = None,
    included_in_area_allocation_count: int | None = None,
    large_rooms_merged_count: int | None = None,
    medium_rooms_kept_count: int | None = None,
    small_rooms_kept_count: int | None = None,
    open_areas_kept_count: int | None = None,
    chinese_label_support_enabled: bool | None = None,
    matched_zh_labels_count: int | None = None,
    matched_en_labels_count: int | None = None,
    lexicon_hit_count: int | None = None,
    predicted_room_type_hint_counts: dict | None = None,
    body_segmentation_domain_metrics: dict | None = None,
    total_area_input: float | None = None,
    area_source: str | None = None,
) -> None:
    logs_dir = get_logs_dir()
    logs_dir.mkdir(parents=True, exist_ok=True)
    log_path = logs_dir / f"{analysis_id}.json"
    entry = {
        "analysis_id": analysis_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "total_duration_ms": total_duration_ms,
        "stages": stages,
        "input_summary": input_summary,
        "status": status,
    }
    if error_type:
        entry["error_type"] = error_type
    if error_stage:
        entry["error_stage"] = error_stage
    if requested_model_type is not None:
        entry["requested_model_type"] = requested_model_type
    if requested_model_id is not None:
        entry["requested_model_id"] = requested_model_id
    if actual_segmenter is not None:
        entry["actual_segmenter"] = actual_segmenter
    if proposal_boxes_count is not None:
        entry["proposal_boxes_count"] = proposal_boxes_count
    if raw_masks_count is not None:
        entry["raw_masks_count"] = raw_masks_count
    if polygons_count is not None:
        entry["polygons_count"] = polygons_count
    if used_whole_image_proposal is not None:
        entry["used_whole_image_proposal"] = used_whole_image_proposal
    if used_scale_override is not None:
        entry["used_scale_override"] = used_scale_override
    if scale_missing is not None:
        entry["scale_missing"] = scale_missing
    if fallback_taken is not None:
        entry["fallback_taken"] = fallback_taken
    if mode is not None:
        entry["mode"] = mode
    if filtered_masks_count is not None:
        entry["filtered_masks_count"] = filtered_masks_count
    if deduplicated_masks_count is not None:
        entry["deduplicated_masks_count"] = deduplicated_masks_count
    if final_masks_count is not None:
        entry["final_masks_count"] = final_masks_count
    if inference_time_ms is not None:
        entry["inference_time_ms"] = inference_time_ms
    if pipeline_route is not None:
        entry["pipeline_route"] = pipeline_route
    if main_masks_count is not None:
        entry["main_masks_count"] = main_masks_count
    if room_candidates_count is not None:
        entry["room_candidates_count"] = room_candidates_count
    if room_candidates_before_validation is not None:
        entry["room_candidates_before_validation"] = room_candidates_before_validation
    if valid_rooms_count is not None:
        entry["valid_rooms_count"] = valid_rooms_count
    if dropped_room_candidates_count is not None:
        entry["dropped_room_candidates_count"] = dropped_room_candidates_count
    if dropped_reasons is not None:
        entry["dropped_reasons"] = dropped_reasons
    if ocr_executed_room_count is not None:
        entry["ocr_executed_room_count"] = ocr_executed_room_count
    if area_executed_room_count is not None:
        entry["area_executed_room_count"] = area_executed_room_count
    if area_source_summary is not None:
        entry["area_source_summary"] = area_source_summary
    if structure_bbox_used is not None:
        entry["structure_bbox_used"] = structure_bbox_used
    if structure_bbox_fallback is not None:
        entry["structure_bbox_fallback"] = structure_bbox_fallback
    if resize_scale is not None:
        entry["resize_scale"] = resize_scale
    if original_override is not None:
        entry["original_override"] = original_override
    if adjusted_override is not None:
        entry["adjusted_override"] = adjusted_override
    if structure_bbox_source is not None:
        entry["structure_bbox_source"] = structure_bbox_source
    if ignored_border_components_count is not None:
        entry["ignored_border_components_count"] = ignored_border_components_count
    if fallback_to_full_image is not None:
        entry["fallback_to_full_image"] = fallback_to_full_image
    if floorplan_type is not None:
        entry["floorplan_type"] = floorplan_type
    if classifier_features is not None:
        entry["classifier_features"] = classifier_features
    if strong_closed_rooms_count is not None:
        entry["strong_closed_rooms_count"] = strong_closed_rooms_count
    if large_space_candidates_count is not None:
        entry["large_space_candidates_count"] = large_space_candidates_count
    if small_space_candidates_count is not None:
        entry["small_space_candidates_count"] = small_space_candidates_count
    if high_confidence_rooms_count is not None:
        entry["high_confidence_rooms_count"] = high_confidence_rooms_count
    if low_confidence_rooms_count is not None:
        entry["low_confidence_rooms_count"] = low_confidence_rooms_count
    if unresolved_area_count is not None:
        entry["unresolved_area_count"] = unresolved_area_count
    if dropped_count_by_reason is not None:
        entry["dropped_count_by_reason"] = dropped_count_by_reason
    if unresolved_reinterpreted_count is not None:
        entry["unresolved_reinterpreted_count"] = unresolved_reinterpreted_count
    if splitter_strategy_used is not None:
        entry["splitter_strategy_used"] = splitter_strategy_used
    if filled_room_count is not None:
        entry["filled_room_count"] = filled_room_count
    if fill_growth_pixels is not None:
        entry["fill_growth_pixels"] = fill_growth_pixels
    if fill_stopped_by_wall_count is not None:
        entry["fill_stopped_by_wall_count"] = fill_stopped_by_wall_count
    if fill_stopped_by_neighbour_count is not None:
        entry["fill_stopped_by_neighbour_count"] = fill_stopped_by_neighbour_count
    if door_closing_strength is not None:
        entry["door_closing_strength"] = door_closing_strength
    if text_suppression_enabled is not None:
        entry["text_suppression_enabled"] = text_suppression_enabled
    if ocr_names_matched_count is not None:
        entry["ocr_names_matched_count"] = ocr_names_matched_count
    if semantic_size_role_counts is not None:
        entry["semantic_size_role_counts"] = semantic_size_role_counts
    if fragment_candidate_count is not None:
        entry["fragment_candidate_count"] = fragment_candidate_count
    if included_in_area_allocation_count is not None:
        entry["included_in_area_allocation_count"] = included_in_area_allocation_count
    if large_rooms_merged_count is not None:
        entry["large_rooms_merged_count"] = large_rooms_merged_count
    if medium_rooms_kept_count is not None:
        entry["medium_rooms_kept_count"] = medium_rooms_kept_count
    if small_rooms_kept_count is not None:
        entry["small_rooms_kept_count"] = small_rooms_kept_count
    if open_areas_kept_count is not None:
        entry["open_areas_kept_count"] = open_areas_kept_count
    if chinese_label_support_enabled is not None:
        entry["chinese_label_support_enabled"] = chinese_label_support_enabled
    if matched_zh_labels_count is not None:
        entry["matched_zh_labels_count"] = matched_zh_labels_count
    if matched_en_labels_count is not None:
        entry["matched_en_labels_count"] = matched_en_labels_count
    if lexicon_hit_count is not None:
        entry["lexicon_hit_count"] = lexicon_hit_count
    if predicted_room_type_hint_counts is not None:
        entry["predicted_room_type_hint_counts"] = predicted_room_type_hint_counts
    if body_segmentation_domain_metrics is not None:
        entry["body_segmentation_domain"] = body_segmentation_domain_metrics
    if total_area_input is not None:
        entry["total_area_input"] = total_area_input
    if area_source is not None:
        entry["area_source"] = area_source
    try:
        with open(log_path, "w", encoding="utf-8") as f:
            json.dump(entry, f, ensure_ascii=False, indent=2)
        logger.info("analysis_log: wrote %s", log_path)
    except OSError as e:
        logger.error("analysis_log: failed to write %s: %s", log_path, e)

