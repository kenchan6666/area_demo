"""Small image upscale for floor plan analysis - 004-fix-analysis-small-image."""
from __future__ import annotations

import logging

import cv2
import numpy as np

from app.core.config import (
    get_small_image_max_side_after_upscale,
    get_small_image_threshold,
)

logger = logging.getLogger(__name__)


def upscale_small_image(
    img: np.ndarray,
    *,
    threshold: int | None = None,
    max_side: int | None = None,
) -> np.ndarray:
    if img is None or img.size == 0:
        raise ValueError("Image is empty")
    h, w = img.shape[:2]
    th = threshold if threshold is not None else get_small_image_threshold()
    ms = max_side if max_side is not None else get_small_image_max_side_after_upscale()
    if min(h, w) >= th:
        logger.info("image_resize: upscale skipped (min_side=%d >= threshold=%d)", min(h, w), th)
        return img
    scale = max(2.0, th / min(h, w))
    logger.info("image_resize: upscale_small_image in=%dx%d threshold=%d scale=%.2f", h, w, th, scale)
    new_h = int(h * scale)
    new_w = int(w * scale)
    if max(new_h, new_w) > ms:
        ratio = ms / max(new_h, new_w)
        new_h = int(new_h * ratio)
        new_w = int(new_w * ratio)
    if new_h < 1 or new_w < 1:
        return img
    interp = cv2.INTER_CUBIC if scale > 1 else cv2.INTER_LINEAR
    resized = cv2.resize(img, (new_w, new_h), interpolation=interp)
    logger.info("image_resize: upscale_small_image out=%dx%d", new_h, new_w)
    return resized


def resize_to_max_side(
    img: np.ndarray,
    *,
    max_side: int = 1024,
) -> np.ndarray:
    if img is None or img.size == 0:
        raise ValueError("Image is empty")
    h, w = img.shape[:2]
    current_max = max(h, w)
    if current_max <= 0:
        return img
    if current_max == max_side:
        logger.info("image_resize: resize_to_max_side skipped (already max_side=%d)", max_side)
        return img
    scale = max_side / current_max
    logger.info("image_resize: resize_to_max_side in=%dx%d max_side=%d scale=%.4f", h, w, max_side, scale)
    new_h = int(h * scale)
    new_w = int(w * scale)
    if new_h < 1 or new_w < 1:
        return img
    interp = cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR
    out = cv2.resize(img, (new_w, new_h), interpolation=interp)
    logger.info("image_resize: resize_to_max_side out=%dx%d", new_h, new_w)
    return out


def resize_to_max_side_with_scale(
    img: np.ndarray,
    *,
    max_side: int = 1024,
) -> tuple[np.ndarray, float]:
    if img is None or img.size == 0:
        raise ValueError("Image is empty")
    h, w = img.shape[:2]
    current_max = max(h, w)
    if current_max <= 0:
        return (img, 1.0)
    if current_max == max_side:
        logger.info("image_resize: resize_to_max_side_with_scale skipped (already max_side=%d)", max_side)
        return (img, 1.0)
    scale = max_side / current_max
    new_h = int(h * scale)
    new_w = int(w * scale)
    if new_h < 1 or new_w < 1:
        return (img, 1.0)
    interp = cv2.INTER_AREA if scale < 1 else cv2.INTER_LINEAR
    out = cv2.resize(img, (new_w, new_h), interpolation=interp)
    logger.info("image_resize: resize_to_max_side_with_scale in=%dx%d out=%dx%d scale=%.4f", h, w, new_h, new_w, scale)
    return (out, scale)

