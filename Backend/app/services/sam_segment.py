"""SAM 2 room segmentation - Ultralytics sam2_b.pt, segment-everything (Constitution §2).
003-finetuned-sam2: segment_rooms_finetuned_sam2 with official SAM2 + finetuned checkpoint + OpenCV proposals.
"""
from __future__ import annotations

import logging
import sys
from pathlib import Path
from typing import List

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# segment-everything 參數：降低點密度可減少同一房間被 split 成多個 mask（over-segmentation）
# 32=密集（~32 pt/side），平面圖建議 8–12 較疏，減少 Formal Living x2 等情況
DEFAULT_CROP_N_LAYERS = 0  # 0 減少過分割；1 可找出較小房間但易拆分
DEFAULT_POINTS_STRIDE = 10  # 點網格密度，8–12 ≈ 每 200–300 px 一對應點，減 over-segmentation


def segment_rooms(
    image: np.ndarray,
    *,
    model_variant: str = "sam2_b",
    crop_n_layers: int = DEFAULT_CROP_N_LAYERS,
    points_stride: int = DEFAULT_POINTS_STRIDE,
    device: str | None = None,
) -> List[np.ndarray]:
    """
    Segment room regions from floor plan image.
    使用 segment-everything，依圖形結構分割；OCR 僅用於尺度與名稱匹配，不作 prompt。
    model_variant: sam2_t | sam2_b | sam2_l
    Image: binary 0/255 HxW（preprocessed）或 BGR HxWx3（原圖）；SAM 會轉為 HxWx3。
    Returns list of masks (HxW uint8, 0 or 255 per pixel).
    """
    if image is None or image.size == 0:
        raise ValueError("Image is empty")
    if len(image.shape) == 2:
        im = np.stack([image] * 3, axis=-1)
    else:
        im = image.copy()
    try:
        from ultralytics import SAM
    except ImportError as e:
        raise ImportError("Ultralytics SAM 2 需要安裝 ultralytics 套件") from e
    sam_file = f"{model_variant}.pt" if not model_variant.endswith(".pt") else model_variant
    model = SAM(sam_file)
    import sys
    import torch
    # 裝置選擇：Linux 預設用 GPU；Windows 預設 CPU（nms 問題），但 device="cuda" 可強制嘗試 GPU
    use_cuda = (device == "cuda" and torch.cuda.is_available()) or (
        device is None and sys.platform != "win32" and torch.cuda.is_available()
    )
    target_device = "cuda" if use_cuda else "cpu"
    if use_cuda and hasattr(model, "model"):
        model.model.to("cuda")
    # 嘗試傳入降低過分割的參數；若 Ultralytics 不支援（SyntaxError: not a valid YOLO argument）則 fallback
    sam_kwargs: dict = {"device": target_device}
    # 點密度 12 分離 Formal Living/Dining、捕捉 Entrance；min_mask 150 保留小房間
    extra = {"points_per_side": 12, "crop_n_layers": 0, "min_mask_region_area": 150}
    try:
        results = model(im, **{**sam_kwargs, **extra})
    except (SyntaxError, TypeError, KeyError) as e:
        if "not a valid" in str(e) or "YOLO argument" in str(e):
            # Windows + CUDA 會觸發 torchvision::nms NotImplementedError，fallback 一律用 CPU
            fallback_device = "cpu" if sys.platform == "win32" else target_device
            try:
                results = model(im, device=fallback_device)
            except (NotImplementedError, RuntimeError) as nms_e:
                if "torchvision::nms" in str(nms_e) or "nms" in str(nms_e).lower() or "cuda" in str(nms_e).lower():
                    if hasattr(model, "predictor"):
                        model.predictor = None
                    if hasattr(model, "model"):
                        model.model.to("cpu")
                    results = model(im, device="cpu")
                else:
                    raise
        else:
            raise
    except (NotImplementedError, RuntimeError) as e:
        if "torchvision::nms" in str(e) or "CUDA" in str(e) or "cuda" in str(e).lower():
            if hasattr(model, "predictor"):
                model.predictor = None
            if hasattr(model, "model"):
                model.model.to("cpu")
            results = model(im, device="cpu")
        else:
            raise
    masks: List[np.ndarray] = []
    if results and len(results) > 0:
        r = results[0]
        if r.masks is not None and r.masks.data is not None:
            for i in range(len(r.masks.data)):
                m = r.masks.data[i].cpu().numpy()
                if m.dtype != np.uint8:
                    m = (m > 0.5).astype(np.uint8) * 255
                masks.append(m)
    return masks


# -----------------------------------------------------------------------------
# Finetuned SAM2 (official SAM2 + finetuned checkpoint + OpenCV proposals)
# -----------------------------------------------------------------------------

_FINETUNED_SAM2_PREDICTOR: object | None = None


def segment_rooms_finetuned_sam2(  # LEGACY: proposal-box 房間實例發現，主路徑用 segment_main_body
    original_bgr: np.ndarray,
    *,
    proposal_binary: np.ndarray | None = None,
    model_id: str | None = None,
    device: str | None = None,
    is_small_image: bool = False,
    force_whole_image: bool = False,
) -> tuple[List[np.ndarray], dict] | None:
    """
    Segment room regions using official SAM2 + finetuned checkpoint + OpenCV proposal boxes.

    Uses build_sam2 from sam2_repo, loads base checkpoint then finetuned state_dict.
    Proposal boxes from preprocess_for_proposals(proposal_binary) are passed to predict(box=...).
    Image is converted BGR→RGB per FR-013.

    Args:
        original_bgr: Original BGR image (HxWx3).
        proposal_binary: Preprocessed binary image for proposal generation. If None, uses
            preprocess(original_bgr) to get binary.
        model_id: Ignored (single finetuned model); reserved for future multi-model.
        device: cuda | cpu | None (uses config default).

    Returns:
        List of masks (HxW uint8, 0 or 255) or None if SAM2/finetuned unavailable.
    """
    global _FINETUNED_SAM2_PREDICTOR

    if original_bgr is None or original_bgr.size == 0:
        raise ValueError("original_bgr is empty")
    if len(original_bgr.shape) != 3 or original_bgr.shape[2] != 3:
        raise ValueError("original_bgr must be BGR HxWx3")

    from app.core.config import (
        get_finetuned_sam2_base_ckpt,
        get_finetuned_sam2_config,
        get_finetuned_sam2_device,
        get_finetuned_sam2_tuned_ckpt,
        get_floorplan_models_dir,
        get_sam2_repo_path,
    )
    from app.services.proposal_boxes import preprocess_for_proposals
    from app.services.preprocess import preprocess

    repo_path = get_sam2_repo_path()
    if not repo_path.exists():
        logger.debug("segment_rooms_finetuned_sam2: sam2_repo not found at %s", repo_path)
        return None

    # Resolve tuned checkpoint
    tuned_ckpt = get_finetuned_sam2_tuned_ckpt()
    if not tuned_ckpt:
        models_dir = get_floorplan_models_dir()
        if not models_dir.exists():
            logger.debug("segment_rooms_finetuned_sam2: no tuned ckpt and models_dir missing")
            return None
        candidates = sorted(models_dir.glob("sam2_floorplan*.pt"))
        if not candidates:
            logger.debug("segment_rooms_finetuned_sam2: no sam2_floorplan*.pt in %s", models_dir)
            return None
        tuned_ckpt = str(candidates[0])
    else:
        tuned_ckpt = str(Path(tuned_ckpt).resolve())
    if not Path(tuned_ckpt).exists():
        logger.debug("segment_rooms_finetuned_sam2: tuned ckpt not found %s", tuned_ckpt)
        return None

    # Resolve config and base checkpoint
    config_name = get_finetuned_sam2_config() or "configs/sam2.1/sam2.1_hiera_b+.yaml"
    base_ckpt = get_finetuned_sam2_base_ckpt()
    if not base_ckpt:
        base_ckpt = str(repo_path / "checkpoints" / "sam2.1_hiera_base_plus.pt")
    if not Path(base_ckpt).exists():
        logger.debug("segment_rooms_finetuned_sam2: base ckpt not found %s", base_ckpt)
        return None

    dev = (device or get_finetuned_sam2_device()).strip().lower()
    if dev not in ("cuda", "cpu"):
        dev = "cuda"
    import torch
    if dev == "cuda" and not torch.cuda.is_available():
        dev = "cpu"

    try:
        if str(repo_path) not in sys.path:
            sys.path.insert(0, str(repo_path))

        from sam2.build_sam import build_sam2
        from sam2.sam2_image_predictor import SAM2ImagePredictor

        # Build base model and load finetuned state_dict (global cache)
        if _FINETUNED_SAM2_PREDICTOR is None:
            model = build_sam2(
                config_name,
                ckpt_path=base_ckpt,
                device=dev,
                mode="eval",
                apply_postprocessing=True,
            )
            try:
                state = torch.load(tuned_ckpt, map_location=dev, weights_only=True)
            except TypeError:
                state = torch.load(tuned_ckpt, map_location=dev)
            state_dict = state.get("model", state) if isinstance(state, dict) else state
            model.load_state_dict(state_dict, strict=False)
            _FINETUNED_SAM2_PREDICTOR = SAM2ImagePredictor(model)
            logger.info("segment_rooms_finetuned_sam2: loaded predictor (base=%s tuned=%s)", base_ckpt, tuned_ckpt)

        predictor: object = _FINETUNED_SAM2_PREDICTOR

        # BGR -> RGB
        rgb = cv2.cvtColor(original_bgr, cv2.COLOR_BGR2RGB)

        # Proposal boxes from binary（force_whole_image 時一律用 whole-image bbox）
        if force_whole_image:
            h, w = rgb.shape[0], rgb.shape[1]
            boxes = [(0, 0, w, h)]
            used_whole_image = True
        else:
            if proposal_binary is None:
                proposal_binary = preprocess(original_bgr)
            if len(proposal_binary.shape) > 2:
                proposal_binary = cv2.cvtColor(proposal_binary, cv2.COLOR_BGR2GRAY)
            boxes = preprocess_for_proposals(proposal_binary, is_small_image=is_small_image)
            used_whole_image = False
            if not boxes:
                h, w = rgb.shape[0], rgb.shape[1]
                boxes = [(0, 0, w, h)]
                used_whole_image = True
                logger.warning("segment_rooms_finetuned_sam2: no proposal boxes, using whole-image bbox")

        predictor.set_image(rgb)
        logger.info(
            "sam_segment: segment_rooms_finetuned_sam2 predict boxes=%d force_whole=%s",
            len(boxes),
            force_whole_image,
        )

        masks_out: List[np.ndarray] = []
        for box in boxes:
            x1, y1, x2, y2 = box
            box_arr = np.array([x1, y1, x2, y2], dtype=np.float32)
            m, iou, _ = predictor.predict(box=box_arr, multimask_output=False)
            if m is not None and m.size > 0:
                mask = m[0] if m.ndim == 3 else m
                if mask.dtype != np.uint8:
                    mask = (mask > 0.5).astype(np.uint8) * 255
                masks_out.append(mask)

        meta = {
            "proposal_boxes_count": len(boxes),
            "used_whole_image_proposal": used_whole_image,
        }
        logger.info(
            "sam_segment: segment_rooms_finetuned_sam2 done masks=%d boxes=%d",
            len(masks_out),
            len(boxes),
        )
        return (masks_out, meta)

    except Exception as e:
        logger.warning("segment_rooms_finetuned_sam2: %s", e, exc_info=True)
        return None


# -----------------------------------------------------------------------------
# LEGACY: Grid multi-point inference - 禁止作為主路徑，僅保留供 fallback/demo
# 006: FR-001 to FR-004
# -----------------------------------------------------------------------------

_POINTS_PER_SIDE_SMALL = 8
_POINTS_PER_SIDE_DEFAULT = 16
_POINTS_PER_SIDE_LARGE = 20
_POINTS_PER_SIDE_MAX = 20


def _get_points_per_side(h: int, w: int) -> int:
    """FR-001: small image 8, default 16, large >1500 up to 20, max 20."""
    mn = min(h, w)
    if mn < 500:
        return _POINTS_PER_SIDE_SMALL
    if mn > 1500:
        return min(_POINTS_PER_SIDE_LARGE, _POINTS_PER_SIDE_MAX)
    return min(_POINTS_PER_SIDE_DEFAULT, _POINTS_PER_SIDE_MAX)


def _generate_grid_points(h: int, w: int, points_per_side: int) -> list[tuple[int, int]]:
    """Generate grid point coordinates (x, y)."""
    pts: list[tuple[int, int]] = []
    step_h = max(1, (h - 1) // (points_per_side + 1) or 1)
    step_w = max(1, (w - 1) // (points_per_side + 1) or 1)
    for i in range(1, points_per_side + 1):
        for j in range(1, points_per_side + 1):
            y = min(i * step_h, h - 1)
            x = min(j * step_w, w - 1)
            pts.append((x, y))
    return pts


def segment_rooms_grid_multipoint(
    original_bgr: np.ndarray,
    *,
    points_per_side: int | None = None,
    model_id: str | None = None,
    device: str | None = None,
) -> tuple[List[np.ndarray], dict] | None:
    """
    Grid point sampling inference. FR-001 to FR-004.
    Each grid point is used as SAM2 prompt; collect all output masks.
    """
    global _FINETUNED_SAM2_PREDICTOR

    if original_bgr is None or original_bgr.size == 0:
        raise ValueError("original_bgr is empty")
    if len(original_bgr.shape) != 3 or original_bgr.shape[2] != 3:
        raise ValueError("original_bgr must be BGR HxWx3")

    from app.core.config import (
        get_finetuned_sam2_base_ckpt,
        get_finetuned_sam2_config,
        get_finetuned_sam2_device,
        get_finetuned_sam2_tuned_ckpt,
        get_floorplan_models_dir,
        get_sam2_repo_path,
    )

    repo_path = get_sam2_repo_path()
    if not repo_path.exists():
        logger.debug("segment_rooms_grid_multipoint: sam2_repo not found")
        return None

    tuned_ckpt = get_finetuned_sam2_tuned_ckpt()
    if not tuned_ckpt:
        models_dir = get_floorplan_models_dir()
        if not models_dir.exists():
            return None
        candidates = sorted(models_dir.glob("sam2_floorplan*.pt"))
        if not candidates:
            return None
        tuned_ckpt = str(candidates[0])
    else:
        tuned_ckpt = str(Path(tuned_ckpt).resolve())
    if not Path(tuned_ckpt).exists():
        return None

    config_name = get_finetuned_sam2_config() or "configs/sam2.1/sam2.1_hiera_b+.yaml"
    base_ckpt = get_finetuned_sam2_base_ckpt()
    if not base_ckpt:
        base_ckpt = str(repo_path / "checkpoints" / "sam2.1_hiera_base_plus.pt")
    if not Path(base_ckpt).exists():
        return None

    dev = (device or get_finetuned_sam2_device()).strip().lower()
    if dev not in ("cuda", "cpu"):
        dev = "cuda"
    import torch
    if dev == "cuda" and not torch.cuda.is_available():
        dev = "cpu"

    try:
        if str(repo_path) not in sys.path:
            sys.path.insert(0, str(repo_path))

        from sam2.build_sam import build_sam2
        from sam2.sam2_image_predictor import SAM2ImagePredictor

        if _FINETUNED_SAM2_PREDICTOR is None:
            model = build_sam2(
                config_name,
                ckpt_path=base_ckpt,
                device=dev,
                mode="eval",
                apply_postprocessing=True,
            )
            try:
                state = torch.load(tuned_ckpt, map_location=dev, weights_only=True)
            except TypeError:
                state = torch.load(tuned_ckpt, map_location=dev)
            state_dict = state.get("model", state) if isinstance(state, dict) else state
            model.load_state_dict(state_dict, strict=False)
            _FINETUNED_SAM2_PREDICTOR = SAM2ImagePredictor(model)
            logger.info("segment_rooms_grid_multipoint: loaded predictor")

        predictor: object = _FINETUNED_SAM2_PREDICTOR
        rgb = cv2.cvtColor(original_bgr, cv2.COLOR_BGR2RGB)
        h, w = rgb.shape[0], rgb.shape[1]
        pts_side = points_per_side if points_per_side is not None else _get_points_per_side(h, w)
        pts_side = min(pts_side, _POINTS_PER_SIDE_MAX)
        grid_pts = _generate_grid_points(h, w, pts_side)

        predictor.set_image(rgb)
        raw_masks: List[np.ndarray] = []
        for (x, y) in grid_pts:
            pt_coords = np.array([[float(x), float(y)]], dtype=np.float32)
            pt_labels = np.array([1], dtype=np.int32)  # 1 = positive
            m, iou_pred, _ = predictor.predict(
                point_coords=pt_coords,
                point_labels=pt_labels,
                multimask_output=True,
            )
            if m is not None and m.size > 0:
                best_idx = int(np.argmax(iou_pred)) if iou_pred is not None and iou_pred.size > 0 else 0
                mask = m[best_idx] if m.ndim == 3 else m[0]
                if mask.dtype != np.uint8:
                    mask = (mask > 0.5).astype(np.uint8) * 255
                raw_masks.append(mask)

        meta = {
            "proposal_boxes_count": len(grid_pts),
            "used_whole_image_proposal": False,
        }
        return (raw_masks, meta)

    except Exception as e:
        logger.warning("segment_rooms_grid_multipoint: %s", e, exc_info=True)
        return None


def run_full_mask_pipeline(  # LEGACY: 全圖 grid multi-point 直接分房間，禁止作為主路徑
    original_bgr: np.ndarray,
    *,
    points_per_side: int | None = None,
    model_id: str | None = None,
    device: str | None = None,
) -> tuple[List[np.ndarray], dict] | None:
    """
    Legacy API 已停用：統一路線下不再提供 full-mask 舊流程。
    為了向後相容保留函式簽名，但永遠回傳 None。
    """
    logger.warning("sam_segment: run_full_mask_pipeline is disabled in unified route")
    return None


# -----------------------------------------------------------------------------
# 007: Main body segmentation - 單主體路線（save_20_val 一致）
# 單一 bbox → 單次 SAM2 predict → 單一 main_mask。禁止 proposal-box 多框路線。
# -----------------------------------------------------------------------------


def _get_finetuned_predictor(device: str | None = None) -> tuple[object, str] | None:
    """載入 finetuned SAM2 predictor，供 segment_main_body_single_box 使用。"""
    global _FINETUNED_SAM2_PREDICTOR

    from app.core.config import (
        get_finetuned_sam2_base_ckpt,
        get_finetuned_sam2_config,
        get_finetuned_sam2_device,
        get_finetuned_sam2_tuned_ckpt,
        get_floorplan_models_dir,
        get_sam2_repo_path,
    )
    import torch

    repo_path = get_sam2_repo_path()
    if not repo_path.exists():
        return None
    tuned_ckpt = get_finetuned_sam2_tuned_ckpt()
    if not tuned_ckpt:
        models_dir = get_floorplan_models_dir()
        if not models_dir.exists():
            return None
        candidates = sorted(models_dir.glob("sam2_floorplan*.pt"))
        if not candidates:
            return None
        tuned_ckpt = str(candidates[0])
    else:
        tuned_ckpt = str(Path(tuned_ckpt).resolve())
    if not Path(tuned_ckpt).exists():
        return None
    config_name = get_finetuned_sam2_config() or "configs/sam2.1/sam2.1_hiera_b+.yaml"
    base_ckpt = get_finetuned_sam2_base_ckpt()
    if not base_ckpt:
        base_ckpt = str(repo_path / "checkpoints" / "sam2.1_hiera_base_plus.pt")
    if not Path(base_ckpt).exists():
        return None
    dev = (device or get_finetuned_sam2_device()).strip().lower()
    if dev not in ("cuda", "cpu"):
        dev = "cuda"
    if dev == "cuda" and not torch.cuda.is_available():
        dev = "cpu"

    try:
        if str(repo_path) not in sys.path:
            sys.path.insert(0, str(repo_path))
        from sam2.build_sam import build_sam2
        from sam2.sam2_image_predictor import SAM2ImagePredictor

        if _FINETUNED_SAM2_PREDICTOR is None:
            model = build_sam2(
                config_name,
                ckpt_path=base_ckpt,
                device=dev,
                mode="eval",
                apply_postprocessing=True,
            )
            try:
                state = torch.load(tuned_ckpt, map_location=dev, weights_only=True)
            except TypeError:
                state = torch.load(tuned_ckpt, map_location=dev)
            state_dict = state.get("model", state) if isinstance(state, dict) else state
            model.load_state_dict(state_dict, strict=False)
            _FINETUNED_SAM2_PREDICTOR = SAM2ImagePredictor(model)
            logger.info("sam_segment: _get_finetuned_predictor loaded (base=%s tuned=%s)", base_ckpt, tuned_ckpt)
        return (_FINETUNED_SAM2_PREDICTOR, dev)
    except Exception as e:
        logger.warning("sam_segment: _get_finetuned_predictor failed %s", e, exc_info=True)
        return None


def segment_main_body(
    image: np.ndarray,
    *,
    body_bbox_hint: list[float] | None = None,
    device: str | None = None,
) -> tuple[np.ndarray | None, dict]:
    """
    007 主路徑：單主體分割。單一 bbox → 單次 SAM2 predict → 單一 main_mask_raw。
    僅允許 unified 主流程，不走多 proposal-box 路線。

    Args:
        image: BGR HxWx3
        body_bbox_hint: [x1,y1,x2,y2] 主體框，None 則用整圖 [0,0,w-1,h-1]
        device: cuda | cpu | None

    Returns:
        (main_mask_raw, meta) 或 (None, meta)
        meta: main_masks_count, structure_bbox_fallback, main_segmentation_mode
    """
    if image is None or image.size == 0:
        raise ValueError("image is empty")
    if len(image.shape) != 3 or image.shape[2] != 3:
        raise ValueError("image must be BGR HxWx3")

    h, w = image.shape[0], image.shape[1]
    logger.info("sam_segment: segment_main_body start image=%dx%d device=%s mode=single-body", h, w, device or "auto")

    # 解析 bbox：若無 hint 則用整圖
    if body_bbox_hint is not None and len(body_bbox_hint) >= 4:
        x1, y1, x2, y2 = float(body_bbox_hint[0]), float(body_bbox_hint[1]), float(body_bbox_hint[2]), float(body_bbox_hint[3])
        structure_bbox_fallback = False
    else:
        x1, y1, x2, y2 = 0.0, 0.0, float(w - 1), float(h - 1)
        structure_bbox_fallback = True
        logger.info("sam_segment: segment_main_body no body_bbox_hint, fallback to full image [0,0,%d,%d]", w - 1, h - 1)

    box_arr = np.array([x1, y1, x2, y2], dtype=np.float32)
    predictor_result = _get_finetuned_predictor(device)
    if predictor_result is None:
        meta = {"main_masks_count": 0, "structure_bbox_fallback": structure_bbox_fallback, "main_segmentation_mode": "single-body"}
        logger.warning("sam_segment: segment_main_body finetuned predictor unavailable")
        return (None, meta)

    predictor, _ = predictor_result
    rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    predictor.set_image(rgb)

    m, iou_pred, _ = predictor.predict(box=box_arr, multimask_output=False)
    if m is None or m.size == 0:
        meta = {"main_masks_count": 0, "structure_bbox_fallback": structure_bbox_fallback, "main_segmentation_mode": "single-body"}
        logger.warning("sam_segment: segment_main_body predict returned empty")
        return (None, meta)

    mask = m[0] if m.ndim == 3 else m
    if mask.dtype != np.uint8:
        mask = (mask > 0.5).astype(np.uint8) * 255

    main_pixels = int(np.sum(mask > 0))
    meta = {
        "main_masks_count": 1,
        "structure_bbox_fallback": structure_bbox_fallback,
        "main_segmentation_mode": "single-body",
    }
    logger.info(
        "sam_segment: segment_main_body done main_masks_count=1 mode=single-body structure_bbox_fallback=%s main_pixels=%d",
        structure_bbox_fallback,
        main_pixels,
    )
    return (mask, meta)


def segment_rooms_with_fallback(
    preprocessed: np.ndarray,
    original: np.ndarray | None = None,
    *,
    model_variant: str = "sam2_b",
    crop_n_layers: int = DEFAULT_CROP_N_LAYERS,
    points_stride: int = DEFAULT_POINTS_STRIDE,
    min_masks_for_success: int = 2,
    device: str | None = None,
) -> List[np.ndarray]:
    """
    先以 preprocessed 分割；若結果過少（<= min_masks_for_success），且提供 original，則改用原圖重試。
    device: "cuda" | "cpu" | None；顯式傳 "cuda" 時 Windows 也會嘗試 GPU
    """
    masks = segment_rooms(
        preprocessed, model_variant=model_variant,
        crop_n_layers=crop_n_layers, points_stride=points_stride,
        device=device
    )
    if len(masks) <= min_masks_for_success and original is not None and original.size > 0:
        masks_orig = segment_rooms(
            original, model_variant=model_variant,
            crop_n_layers=crop_n_layers, points_stride=points_stride,
            device=device
        )
        if len(masks_orig) > len(masks):
            return masks_orig
    return masks
