"""Analyze router - POST /api/analyze for floor plan processing."""
from __future__ import annotations

import asyncio
import base64
import logging
import time
import uuid
from datetime import datetime, timezone

import cv2
import filetype
import numpy as np
from typing import Optional
from pydantic import ValidationError as PydanticValidationError

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.middleware.auth_deps import get_optional_user
from app.core.config import (
    get_analyze_max_concurrent,
    get_pipeline_resize_max_side,
    get_verify_mode_resize_max_side,
)
from app.schemas import AnalysisResultSchema, AnalyzeRequestValidation
from app.services.analysis import create_log_entry
from app.services.analysis import save as save_analysis_result
from app.services.image import bytes_to_image
from app.services.pipeline import run_unified_pipeline_production, run_unified_pipeline_verify
from app.services.validators import ValidationError, validate_upload
from shapely.geometry import Polygon

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["analyze"])

# Semaphore for concurrency limit (FR-014)
_ANALYZE_SEMAPHORE: asyncio.Semaphore | None = None


def _get_analyze_semaphore() -> asyncio.Semaphore:
    global _ANALYZE_SEMAPHORE
    if _ANALYZE_SEMAPHORE is None:
        _ANALYZE_SEMAPHORE = asyncio.Semaphore(get_analyze_max_concurrent())
    return _ANALYZE_SEMAPHORE


def _body_segmentation_domain_metrics_from_ctx(ctx) -> dict | None:
    """Unified pipeline：main_body 硬約束域指標（寫入 analysis log）。"""
    if ctx is None:
        return None
    return {
        "main_body_domain_pixels": getattr(ctx, "main_body_domain_pixels", None),
        "main_body_bbox_xyxy": getattr(ctx, "main_body_bbox_xyxy", None),
        "wall_pixels_inside_body": getattr(ctx, "wall_pixels_inside_body", None),
        "wall_pixels_outside_body": getattr(ctx, "wall_pixels_outside_body", None),
        "wall_ratio_inside_body": getattr(ctx, "wall_ratio_inside_body", None),
        "seeds_clipped_to_body_count": getattr(ctx, "seeds_clipped_to_body_count", None),
        "seeds_dropped_outside_body_count": getattr(ctx, "seeds_dropped_outside_body_count", None),
        "fill_stopped_by_body_boundary": getattr(ctx, "fill_stopped_by_body_boundary", None),
        "fill_pixels_clipped_to_body": getattr(ctx, "fill_pixels_clipped_to_body", None),
        "candidate_masks_leakage_count": getattr(ctx, "candidate_masks_leakage_count", None),
        "candidate_outside_body_px_removed": getattr(ctx, "candidate_outside_body_px_removed", None),
        "polygon_clip_area_removed_approx": getattr(ctx, "polygon_clip_area_removed_approx", None),
        "segmentation_unreliable_due_to_body_leakage": getattr(
            ctx, "segmentation_unreliable_due_to_body_leakage", None
        ),
        "segmentation_body_leakage_warning": getattr(ctx, "segmentation_body_leakage_warning", None),
    }


def _geom_to_draw_parts(geom):
    """Yield Polygon parts from Polygon or MultiPolygon for drawing."""
    if hasattr(geom, "geoms"):
        for g in geom.geoms:
            yield g
    elif hasattr(geom, "exterior") and geom.exterior:
        yield geom


# Fallback 1x1 transparent PNG when no masks
_PLACEHOLDER_MASK_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="


def _log_analysis_failure(
    analysis_id: str,
    t_start: float,
    t_fail: float,
    t_load: float,
    t_preprocess: float,
    t_segment: float,
    t_polygon: float,
    t_ocr: float,
    t_area: float,
    image,
    content: bytes,
    ext: str,
    error_type: str,
    error_stage: str,
) -> None:
    """Write failed analysis log. image may be None if failed before bytes_to_image."""
    stages = {
        "load": (t_load - t_start) * 1000,
        "preprocess": (t_preprocess - t_load) * 1000,
        "segment": (t_segment - t_preprocess) * 1000,
        "polygon": (t_polygon - t_segment) * 1000,
        "ocr": (t_ocr - t_polygon) * 1000,
        "area": (t_area - t_ocr) * 1000,
    }
    try:
        w, h = (image.shape[1], image.shape[0]) if image is not None else (0, 0)
    except Exception:
        w, h = 0, 0
    input_summary = {"width": w, "height": h, "format": ext, "file_size_bytes": len(content)}
    create_log_entry(
        analysis_id=analysis_id,
        stages=stages,
        input_summary=input_summary,
        total_duration_ms=(t_fail - t_start) * 1000,
        status="failed",
        error_type=error_type,
        error_stage=error_stage,
    )


@router.post("/analyze", response_model=AnalysisResultSchema)
async def analyze_floor_plan(
    file: UploadFile = File(...),
    device: Optional[str] = Form(None),
    mode: Optional[str] = Form("production"),
    total_area: Optional[float] = Form(None),
    unit: Optional[str] = Form("sqft"),
    close_doors: Optional[bool] = Form(True),
    door_assignment_mode: Optional[str] = Form("bridge"),
    current_user: Optional[dict] = Depends(get_optional_user),
):
    """
    Analyze uploaded floor plan image (PNG/JPG/PDF).
    """
    logger.info("=" * 60)
    content: bytes
    ext: str
    filename_for_log: str

    try:
        content = await file.read()
        filename_for_log = file.filename or "(unnamed)"
        logger.info("analyze: REQUEST START filename=%s size=%d bytes", filename_for_log, len(content))
        validate_upload(
            file_content=content,
            content_type=file.content_type or "",
            filename=filename_for_log,
        )
    except ValidationError as e:
        logger.warning("analyze: validation failed %s", e)
        raise HTTPException(status_code=400, detail=str(e)) from e
    kind = filetype.guess(content)
    ext = kind.extension.lower() if kind else "png"

    if ext not in ("png", "jpg", "jpeg", "pdf"):
        ext = "png"
    logger.info("analyze: detected ext=%s", ext)

    analysis_id = str(uuid.uuid4())
    t_start = time.perf_counter()
    t_load = t_preprocess = t_segment = t_polygon = t_ocr = t_area = t_start

    try:
        image = bytes_to_image(content, ext)
        t_load = time.perf_counter()
        orig_h, orig_w = image.shape[0], image.shape[1]
        logger.info("analyze: image loaded shape=%dx%d ext=%s analysis_id=%s", orig_w, orig_h, ext, analysis_id)

        # 005: 僅支援 unified 主流程（verify / production）
        req_mode = (mode or "production").strip().lower()
        if req_mode not in ("verify", "production"):
            req_mode = "production"
        if req_mode == "production":
            try:
                AnalyzeRequestValidation(total_area=total_area, unit=unit or "")
            except PydanticValidationError as e:
                raise HTTPException(status_code=422, detail=f"v1.1 requires valid total_area+unit: {e.errors()}") from e

        if req_mode == "verify":
            t_preprocess = time.perf_counter()
            async with _get_analyze_semaphore():
                out = run_unified_pipeline_verify(
                    image,
                    max_side=get_verify_mode_resize_max_side(),
                    device=(device or "").strip().lower() or None,
                    close_doors=bool(close_doors),
                    door_assignment_mode=str(door_assignment_mode or "bridge"),
                )
            t_end = time.perf_counter()
            main_mask = out.get("main_mask")
            room_masks = out.get("room_candidates", [])
            valid_polygons = out.get("valid_rooms", [])
            ctx = out.get("context")
            img = out.get("image", image)
            if not valid_polygons:
                raise HTTPException(status_code=422, detail="主流程无法有效分割，无法处理此图")
            main_overlay = _PLACEHOLDER_MASK_B64
            if main_mask is not None and main_mask.size > 0:
                from shapely.geometry import Polygon
                h, w = main_mask.shape[:2]
                contours, _ = cv2.findContours(main_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                main_poly = None
                for cnt in contours:
                    if cv2.contourArea(cnt) < 100:
                        continue
                    approx = cv2.approxPolyDP(cnt, 5, closed=True)
                    if len(approx) < 3:
                        continue
                    try:
                        main_poly = Polygon([[float(p[0][0]), float(p[0][1])] for p in approx])
                    except Exception:
                        continue
                    break
                if main_poly is not None:
                    main_overlay = _build_mask_overlay((h, w), [main_poly])
            room_overlay = _build_segmentation_filled_overlay(img.shape[:2], valid_polygons)
            room_masks_b64 = []
            for m in room_masks:
                if m.dtype != np.uint8:
                    m = (m > 0).astype(np.uint8) * 255
                _, buf = cv2.imencode(".png", m)
                room_masks_b64.append(base64.b64encode(buf.tobytes()).decode("ascii"))
            stages = {
                "load": (t_load - t_start) * 1000,
                "preprocess": (t_preprocess - t_load) * 1000,
                "segment": (t_end - t_preprocess) * 1000,
                "polygon": 0.0,
                "ocr": 0.0,
                "area": 0.0,
            }
            create_log_entry(
                analysis_id=analysis_id,
                stages=stages,
                input_summary={"width": img.shape[1], "height": img.shape[0], "format": ext, "file_size_bytes": len(content)},
                total_duration_ms=(t_end - t_start) * 1000,
                status="success",
                mode="verify",
                pipeline_route="unified",
                structure_bbox_used=ctx.structure_bbox_used if ctx else None,
                structure_bbox_fallback=ctx.structure_bbox_fallback if ctx else None,
                structure_bbox_source=getattr(ctx, "structure_bbox_source", None) or None,
                ignored_border_components_count=getattr(ctx, "ignored_border_components_count", None),
                fallback_to_full_image=ctx.structure_bbox_fallback if ctx else None,
                resize_scale=getattr(ctx, "resize_scale", None),
                main_masks_count=ctx.main_masks_count if ctx else 0,
                room_candidates_before_validation=ctx.room_candidates_count_before_validation if ctx else 0,
                valid_rooms_count=ctx.valid_rooms_count if ctx else 0,
                dropped_room_candidates_count=ctx.dropped_room_candidates_count if ctx else 0,
                dropped_reasons=ctx.dropped_reasons_summary if ctx else None,
                floorplan_type=getattr(ctx, "floorplan_type", None) or None,
                classifier_features=getattr(ctx, "classifier_features", None) or None,
                strong_closed_rooms_count=getattr(ctx, "strong_closed_rooms_count", None),
                large_space_candidates_count=getattr(ctx, "large_space_candidates_count", None),
                small_space_candidates_count=getattr(ctx, "small_space_candidates_count", None),
                high_confidence_rooms_count=getattr(ctx, "high_confidence_rooms_count", None),
                low_confidence_rooms_count=getattr(ctx, "low_confidence_rooms_count", None),
                unresolved_area_count=getattr(ctx, "unresolved_area_count", None),
                unresolved_reinterpreted_count=getattr(ctx, "unresolved_reinterpreted_count", None),
                dropped_count_by_reason=getattr(ctx, "dropped_count_by_reason", None),
                splitter_strategy_used=getattr(ctx, "splitter_strategy_used", None),
                filled_room_count=getattr(ctx, "filled_room_count", None),
                fill_growth_pixels=getattr(ctx, "fill_growth_pixels", None),
                fill_stopped_by_wall_count=getattr(ctx, "fill_stopped_by_wall_count", None),
                fill_stopped_by_neighbour_count=getattr(ctx, "fill_stopped_by_neighbour_count", None),
                door_closing_strength=getattr(ctx, "door_closing_strength", None),
                text_suppression_enabled=getattr(ctx, "text_suppression_enabled", None),
                ocr_names_matched_count=getattr(ctx, "ocr_names_matched_count", None),
                large_rooms_merged_count=getattr(ctx, "large_rooms_merged_count", None),
                medium_rooms_kept_count=getattr(ctx, "medium_rooms_kept_count", None),
                small_rooms_kept_count=getattr(ctx, "small_rooms_kept_count", None),
                open_areas_kept_count=getattr(ctx, "open_areas_kept_count", None),
                body_segmentation_domain_metrics=_body_segmentation_domain_metrics_from_ctx(ctx),
            )
            verify_result = AnalysisResultSchema(
                analysis_id=analysis_id,
                rooms=[],
                total_area_sqft=0.0,
                total_area_ping=0.0,
                mask_base64=main_overlay,
                segmentation_mask_base64=room_overlay,
                scale_factor=0.0,
                mode="verify",
                room_candidate_masks=room_masks_b64,
                analysis_version="v1.1",
                door_closure_meta=out.get("door_closure_meta"),
                postfix_polygon_meta=out.get("postfix_polygon_meta"),
                closed_wall_mask_meta=out.get("closed_wall_mask_meta"),
                closed_wall_mask_base64=_encode_gray_mask_base64(out.get("closed_wall_mask")),
                door_closure_overlay_base64=_encode_door_overlay_base64(out.get("door_closure_overlay_mask")),
            )
            result_dict = verify_result.model_dump()
            result_dict["timestamp"] = datetime.now(timezone.utc).isoformat()
            save_analysis_result(analysis_id, result_dict)
            logger.info("analyze: verify_mode (unified) DONE valid_rooms=%d room_candidates=%d", ctx.valid_rooms_count if ctx else 0, len(room_masks))
            logger.info("=" * 60)
            return verify_result

        t_preprocess = time.perf_counter()
        async with _get_analyze_semaphore():
            out = run_unified_pipeline_production(
                image,
                max_side=get_pipeline_resize_max_side(),
                device=(device or "").strip().lower() or None,
                total_area=total_area,
                unit=unit or "sqft",
                close_doors=bool(close_doors),
                door_assignment_mode=str(door_assignment_mode or "bridge"),
            )
        t_end = time.perf_counter()
        ctx = out.get("context")
        rooms_list = out.get("rooms_list", [])
        if not rooms_list:
            raise HTTPException(status_code=422, detail="主流程无法有效分割，无法处理此图")
        total_sqft = out.get("total_sqft", 0.0)
        total_ping = out.get("total_ping", 0.0)
        scale_for_area = out.get("scale_for_area", 0.0)
        scale_missing = out.get("scale_missing", True)
        total_area_input = out.get("total_area_input")
        area_source = out.get("area_source")
        polygons = out.get("polygons", [])
        img = out.get("image", image)
        mask_b64 = _build_mask_overlay(img.shape[:2], polygons) if polygons else _PLACEHOLDER_MASK_B64
        if polygons and rooms_list and len(polygons) == len(rooms_list):
            seg_b64 = _build_segmentation_filled_overlay(img.shape[:2], polygons)
        elif rooms_list:
            if polygons:
                logger.warning(
                    "analyze: rooms_list len=%d != polygons len=%d, segmentation fallback to room.polygon (may miss multipolygon parts)",
                    len(rooms_list),
                    len(polygons),
                )
            seg_b64 = _build_segmentation_filled_overlay_from_room_polygons(img.shape[:2], rooms_list)
        elif polygons:
            seg_b64 = _build_segmentation_filled_overlay(img.shape[:2], polygons)
        else:
            seg_b64 = _PLACEHOLDER_MASK_B64
        create_log_entry(
            analysis_id=analysis_id,
            stages={
                "load": (t_load - t_start) * 1000,
                "preprocess": (t_preprocess - t_load) * 1000,
                "segment": (t_end - t_preprocess) * 1000,
                "polygon": 0.0,
                "ocr": 0.0,
                "area": 0.0,
            },
            input_summary={"width": img.shape[1], "height": img.shape[0], "format": ext, "file_size_bytes": len(content)},
            total_duration_ms=(t_end - t_start) * 1000,
            status="success",
            mode="production",
            pipeline_route="unified",
            structure_bbox_used=ctx.structure_bbox_used if ctx else None,
            structure_bbox_fallback=ctx.structure_bbox_fallback if ctx else None,
            structure_bbox_source=getattr(ctx, "structure_bbox_source", None) or None,
            ignored_border_components_count=getattr(ctx, "ignored_border_components_count", None),
            fallback_to_full_image=ctx.structure_bbox_fallback if ctx else None,
            resize_scale=getattr(ctx, "resize_scale", None),
            total_area_input=total_area_input,
            area_source=area_source,
            main_masks_count=ctx.main_masks_count if ctx else 0,
            room_candidates_before_validation=ctx.room_candidates_count_before_validation if ctx else 0,
            valid_rooms_count=ctx.valid_rooms_count if ctx else 0,
            dropped_room_candidates_count=ctx.dropped_room_candidates_count if ctx else 0,
            dropped_reasons=ctx.dropped_reasons_summary if ctx else None,
            ocr_executed_room_count=ctx.ocr_executed_room_count if ctx else 0,
            area_executed_room_count=ctx.area_executed_room_count if ctx else 0,
            area_source_summary=ctx.area_source_summary if ctx else None,
            floorplan_type=getattr(ctx, "floorplan_type", None) or None,
            classifier_features=getattr(ctx, "classifier_features", None) or None,
            strong_closed_rooms_count=getattr(ctx, "strong_closed_rooms_count", None),
            large_space_candidates_count=getattr(ctx, "large_space_candidates_count", None),
            small_space_candidates_count=getattr(ctx, "small_space_candidates_count", None),
            high_confidence_rooms_count=getattr(ctx, "high_confidence_rooms_count", None),
            low_confidence_rooms_count=getattr(ctx, "low_confidence_rooms_count", None),
            unresolved_area_count=getattr(ctx, "unresolved_area_count", None),
            unresolved_reinterpreted_count=getattr(ctx, "unresolved_reinterpreted_count", None),
            dropped_count_by_reason=getattr(ctx, "dropped_count_by_reason", None),
            splitter_strategy_used=getattr(ctx, "splitter_strategy_used", None),
            filled_room_count=getattr(ctx, "filled_room_count", None),
            fill_growth_pixels=getattr(ctx, "fill_growth_pixels", None),
            fill_stopped_by_wall_count=getattr(ctx, "fill_stopped_by_wall_count", None),
            fill_stopped_by_neighbour_count=getattr(ctx, "fill_stopped_by_neighbour_count", None),
            door_closing_strength=getattr(ctx, "door_closing_strength", None),
            text_suppression_enabled=getattr(ctx, "text_suppression_enabled", None),
            ocr_names_matched_count=getattr(ctx, "ocr_names_matched_count", None),
            semantic_size_role_counts=out.get("semantic_size_role_counts"),
            fragment_candidate_count=out.get("fragment_candidate_count"),
            included_in_area_allocation_count=out.get("included_in_area_allocation_count"),
            large_rooms_merged_count=getattr(ctx, "large_rooms_merged_count", None),
            medium_rooms_kept_count=getattr(ctx, "medium_rooms_kept_count", None),
            small_rooms_kept_count=getattr(ctx, "small_rooms_kept_count", None),
            open_areas_kept_count=getattr(ctx, "open_areas_kept_count", None),
            chinese_label_support_enabled=getattr(ctx, "chinese_label_support_enabled", None),
            matched_zh_labels_count=getattr(ctx, "matched_zh_labels_count", None),
            matched_en_labels_count=getattr(ctx, "matched_en_labels_count", None),
            lexicon_hit_count=getattr(ctx, "lexicon_hit_count", None),
            predicted_room_type_hint_counts=getattr(ctx, "predicted_room_type_hint_counts", None),
            body_segmentation_domain_metrics=_body_segmentation_domain_metrics_from_ctx(ctx),
        )
        result_schema = AnalysisResultSchema(
            analysis_id=analysis_id,
            rooms=rooms_list,
            total_area_sqft=round(total_sqft, 2),
            total_area_ping=round(total_ping, 2),
            mask_base64=mask_b64,
            segmentation_mask_base64=seg_b64,
            scale_factor=scale_for_area,
            scale_missing=scale_missing,
            area_reliable=bool(total_area_input and total_area_input > 0),
            main_rooms=out.get("main_rooms"),
            auxiliary_spaces=out.get("auxiliary_spaces"),
            open_areas=out.get("open_areas"),
            fragment_candidates=out.get("fragment_candidates"),
            unresolved_areas=out.get("unresolved_areas"),
            total_area_input=total_area_input,
            area_source=area_source,
            message="請輸入總面積以取得房間面積" if (not total_area_input or total_area_input <= 0) and rooms_list else None,
            ocr_detected_labels=out.get("ocr_detected_labels"),
            analysis_version="v1.1",
            image_width=int(img.shape[1]) if img is not None else None,
            image_height=int(img.shape[0]) if img is not None else None,
            door_closure_meta=out.get("door_closure_meta"),
            postfix_polygon_meta=out.get("postfix_polygon_meta"),
            closed_wall_mask_meta=out.get("closed_wall_mask_meta"),
            closed_wall_mask_base64=_encode_gray_mask_base64(out.get("closed_wall_mask")),
            door_closure_overlay_base64=_encode_door_overlay_base64(out.get("door_closure_overlay_mask")),
        )
        result_dict = result_schema.model_dump()
        result_dict["timestamp"] = datetime.now(timezone.utc).isoformat()
        save_analysis_result(analysis_id, result_dict)
        logger.info("analyze: production (unified) DONE rooms=%d total_sqft=%.2f total_ping=%.2f", len(rooms_list), total_sqft, total_ping)
        logger.info("=" * 60)

        if current_user and total_sqft > 0:
            # Capture closures before async task runs
            # original_image_base64: encode the raw uploaded bytes (not from schema)
            _img_b64 = base64.b64encode(content).decode("ascii")
            _img_w = result_schema.image_width
            _img_h = result_schema.image_height
            _rooms_snap = rooms_list
            _total_ping_snap = total_ping
            _total_area_input_snap = total_area_input
            _unit_snap = unit or "sqft"

            async def _save_area_record():
                try:
                    from app.services.records_store import save_area_record
                    # Serialize full room data including vector_region for later restore
                    def _room_to_dict(r) -> dict:
                        if isinstance(r, dict):
                            return r
                        try:
                            return r.model_dump()
                        except AttributeError:
                            return {k: getattr(r, k, None) for k in (
                                "name", "area_sqft", "area_ping", "area_ratio",
                                "room_index", "vector_region", "measurements",
                                "polygon", "label",
                            )}

                    room_data = [_room_to_dict(r) for r in _rooms_snap[:60]]
                    sqm = round(total_sqft * 0.092903, 2)
                    save_area_record(current_user["id"], {
                        "analysis_id": analysis_id,
                        "total_area_sqft": round(total_sqft, 2),
                        "total_area_sqm": sqm,
                        "total_area_ping": round(_total_ping_snap, 2),
                        "total_area_input": _total_area_input_snap,
                        "unit": _unit_snap,
                        "rooms": room_data,
                        "floor_plan_filename": filename_for_log,
                        "original_image_base64": _img_b64,
                        "image_width": _img_w,
                        "image_height": _img_h,
                    })
                except Exception as _e:
                    logger.warning("area record auto-save failed: %s", _e)
            asyncio.create_task(_save_area_record())

        return result_schema
    except HTTPException as e:
        t_fail = time.perf_counter()
        try:
            img = image
        except NameError:
            img = None
        _log_analysis_failure(
            analysis_id,
            t_start,
            t_fail,
            t_load,
            t_preprocess,
            t_segment,
            t_polygon,
            t_ocr,
            t_area,
            img,
            content,
            ext,
            f"HTTPException({e.status_code})",
            "pipeline",
        )
        logger.warning("analyze: pipeline HTTPException(%d): %s", e.status_code, e.detail)
        raise
    except (ValueError, ImportError) as e:
        t_fail = time.perf_counter()
        try:
            img = image
        except NameError:
            img = None
        _log_analysis_failure(analysis_id, t_start, t_fail, t_load, t_preprocess, t_segment, t_polygon, t_ocr, t_area, img, content, ext, type(e).__name__, "unknown")
        logger.exception("analyze: pipeline error (422): %s", e)
        raise HTTPException(status_code=422, detail=str(e)) from e


def _build_mask_overlay(shape: tuple, polygons: list) -> str:
    """Build base64 PNG of polygon boundaries overlay. Supports Polygon and MultiPolygon."""
    h, w = shape[0], shape[1]
    overlay = np.zeros((h, w, 4), dtype=np.uint8)
    overlay[:, :, 3] = 0
    for geom in polygons:
        for part in _geom_to_draw_parts(geom):
            if part.is_empty or not getattr(part, "exterior", None) or not part.exterior:
                continue
            pts = np.array([[[int(c[0]), int(c[1])] for c in part.exterior.coords]], dtype=np.int32)
            cv2.polylines(overlay, pts, isClosed=True, color=(0, 255, 0, 180), thickness=2)
    _, buf = cv2.imencode(".png", overlay)
    return base64.b64encode(buf.tobytes()).decode("ascii")


# 與前端 ResultPanel ROOM_COLORS 一致，皆為 RGBA（sRGB）
# OpenCV fillPoly 在 4 通道 Mat 上為 BGRA，須轉換否則紅藍對調、與列表色塊對不上
_SEG_COLORS_RGBA = [
    (255, 100, 100, 140),   # 紅
    (100, 200, 255, 140),   # 藍
    (100, 255, 150, 140),   # 綠
    (255, 200, 100, 140),   # 橙
    (200, 100, 255, 140),   # 紫
    (255, 255, 100, 140),   # 黃
    (100, 255, 255, 140),   # 青
    (255, 150, 200, 140),   # 粉
]


def _rgba_to_bgra_cv2(rgba: tuple) -> tuple:
    r, g, b, a = rgba
    return (b, g, r, a)


def _build_segmentation_filled_overlay(shape: tuple, polygons: list) -> str:
    """Build base64 PNG of filled polygon regions. Supports Polygon and MultiPolygon."""
    h, w = shape[0], shape[1]
    overlay = np.zeros((h, w, 4), dtype=np.uint8)
    overlay[:, :, 3] = 0
    for i, geom in enumerate(polygons):
        color = _rgba_to_bgra_cv2(_SEG_COLORS_RGBA[i % len(_SEG_COLORS_RGBA)])
        for part in _geom_to_draw_parts(geom):
            if part.is_empty or not getattr(part, "exterior", None) or not part.exterior:
                continue
            pts = np.array([[[int(c[0]), int(c[1])] for c in part.exterior.coords]], dtype=np.int32)
            cv2.fillPoly(overlay, [pts], color)
    _, buf = cv2.imencode(".png", overlay)
    return base64.b64encode(buf.tobytes()).decode("ascii")


def _build_segmentation_filled_overlay_from_room_polygons(shape: tuple, rooms: list) -> str:
    """
    備援：僅用 room.polygon 填色。注意 API 的 polygon 常為 MultiPolygon 中「最大一塊」，
    完整幾何應優先用 _build_segmentation_filled_overlay(shapely_polygons)。
    顏色索引 i 與 room_index 一致。
    """
    h, w = shape[0], shape[1]
    overlay = np.zeros((h, w, 4), dtype=np.uint8)
    overlay[:, :, 3] = 0
    for i, room in enumerate(rooms):
        coords = getattr(room, "polygon", None) or []
        if not coords or len(coords) < 3:
            continue
        color = _rgba_to_bgra_cv2(_SEG_COLORS_RGBA[i % len(_SEG_COLORS_RGBA)])
        pts = np.array(
            [[[int(float(c[0])), int(float(c[1]))] for c in coords]],
            dtype=np.int32,
        )
        cv2.fillPoly(overlay, [pts], color)
    _, buf = cv2.imencode(".png", overlay)
    return base64.b64encode(buf.tobytes()).decode("ascii")


def _encode_gray_mask_base64(mask: np.ndarray | None) -> str | None:
    """Encode mask to transparent RGBA PNG for UI overlay."""
    if mask is None or mask.size == 0:
        return None
    out = mask
    if out.dtype != np.uint8:
        out = (out > 0).astype(np.uint8) * 255
    if len(out.shape) == 3:
        out = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY)
    alpha = np.where(out > 0, 180, 0).astype(np.uint8)
    rgba = np.zeros((out.shape[0], out.shape[1], 4), dtype=np.uint8)
    rgba[:, :, 0] = 255
    rgba[:, :, 1] = 255
    rgba[:, :, 2] = 255
    rgba[:, :, 3] = alpha
    ok, buf = cv2.imencode(".png", rgba)
    if not ok:
        return None
    return base64.b64encode(buf.tobytes()).decode("ascii")


def _encode_door_overlay_base64(mask: np.ndarray | None) -> str | None:
    """Encode door overlay mask with semantic colors on transparent background."""
    if mask is None or mask.size == 0:
        return None
    out = mask
    if out.dtype != np.uint8:
        out = np.clip(out, 0, 255).astype(np.uint8)
    if len(out.shape) == 3:
        out = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY)
    rgba = np.zeros((out.shape[0], out.shape[1], 4), dtype=np.uint8)

    door_bbox = (out >= 110) & (out < 200)
    bridge_line = (out >= 200) & (out < 250)
    added_wall = out >= 250

    # Door bbox: yellow
    rgba[door_bbox, 0] = 255
    rgba[door_bbox, 1] = 220
    rgba[door_bbox, 2] = 0
    rgba[door_bbox, 3] = 170
    # Bridge line: magenta (most visible)
    rgba[bridge_line, 0] = 255
    rgba[bridge_line, 1] = 0
    rgba[bridge_line, 2] = 255
    rgba[bridge_line, 3] = 230
    # Added wall area: green
    rgba[added_wall, 0] = 80
    rgba[added_wall, 1] = 255
    rgba[added_wall, 2] = 120
    rgba[added_wall, 3] = 190

    ok, buf = cv2.imencode(".png", rgba)
    if not ok:
        return None
    return base64.b64encode(buf.tobytes()).decode("ascii")
