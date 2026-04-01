from __future__ import annotations

import logging
from pathlib import Path

import numpy as np

logger = logging.getLogger(__name__)

_YOLO_MODEL = None
_YOLO_MODEL_PATH: Path | None = None
_YOLO_LOAD_FAILED = False


def _load_yolo_model(model_path: Path):
    global _YOLO_MODEL, _YOLO_MODEL_PATH, _YOLO_LOAD_FAILED
    if _YOLO_MODEL is not None and _YOLO_MODEL_PATH == model_path:
        return _YOLO_MODEL
    if _YOLO_LOAD_FAILED and _YOLO_MODEL is None:
        return None
    if not model_path.exists():
        logger.warning("door_detector: model not found path=%s", model_path)
        _YOLO_LOAD_FAILED = True
        return None
    try:
        from ultralytics import YOLO

        _YOLO_MODEL = YOLO(str(model_path))
        _YOLO_MODEL_PATH = model_path
        _YOLO_LOAD_FAILED = False
        logger.info("door_detector: loaded model path=%s", model_path)
        return _YOLO_MODEL
    except Exception as e:
        logger.warning("door_detector: failed to load YOLO model path=%s err=%s", model_path, e)
        _YOLO_MODEL = None
        _YOLO_MODEL_PATH = None
        _YOLO_LOAD_FAILED = True
        return None


def detect_doors_yolo(
    image_bgr: np.ndarray,
    *,
    model_path: Path,
    conf_threshold: float = 0.35,
) -> list[tuple[int, int, int, int]]:
    """
    Use YOLO model to detect Door objects.
    Returns list of xyxy integer boxes in image coordinates.
    """
    if image_bgr is None or getattr(image_bgr, "size", 0) == 0:
        return []
    model = _load_yolo_model(model_path)
    if model is None:
        return []
    try:
        results = model.predict(image_bgr, conf=float(conf_threshold), verbose=False)
    except Exception as e:
        logger.warning("door_detector: inference failed err=%s", e)
        return []
    if not results:
        return []

    names = getattr(model, "names", {}) or {}
    boxes_out: list[tuple[int, int, int, int]] = []
    h, w = image_bgr.shape[:2]
    for r in results:
        boxes = getattr(r, "boxes", None)
        if boxes is None:
            continue
        for b in boxes:
            try:
                cls_idx = int(b.cls)
                cls_name = str(names.get(cls_idx, "")).strip().lower()
                if "door" not in cls_name:
                    continue
                xyxy = b.xyxy[0].tolist()
                x1 = max(0, min(w - 1, int(round(xyxy[0]))))
                y1 = max(0, min(h - 1, int(round(xyxy[1]))))
                x2 = max(0, min(w - 1, int(round(xyxy[2]))))
                y2 = max(0, min(h - 1, int(round(xyxy[3]))))
                if x2 <= x1 or y2 <= y1:
                    continue
                boxes_out.append((x1, y1, x2, y2))
            except Exception:
                continue
    logger.info("door_detector: detected_doors=%d", len(boxes_out))
    return boxes_out
