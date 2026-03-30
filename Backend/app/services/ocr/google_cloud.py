"""Google Cloud Vision API OCR — 高精度雲端文字識別。"""
from __future__ import annotations

import base64
import logging
import os
import socket
import time
from typing import List, Tuple
from urllib.parse import urlparse

import cv2
import httpx
import numpy as np

logger = logging.getLogger(__name__)

VISION_API_URL = "https://vision.googleapis.com/v1/images:annotate"


def _image_to_base64(image: np.ndarray) -> str:
    """BGR numpy image to base64 JPEG."""
    if image is None or image.size == 0:
        return ""
    if len(image.shape) == 2:
        image = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
    ok, buf = cv2.imencode(".jpg", image)
    if not ok:
        return ""
    return base64.b64encode(buf.tobytes()).decode("ascii")


def run_google_cloud_ocr(image: np.ndarray) -> List[Tuple[List, str]]:
    """
    調用 Google Cloud Vision API 進行 OCR，回傳 [(box_pts, text), ...]。
    box_pts: [[x,y],...] 四個角點，與 EasyOCR 格式一致。
    失敗時回傳空列表。
    """
    api_key = os.environ.get("GOOGLE_CLOUD_VISION_API_KEY", "").strip()
    if not api_key:
        logger.warning("google_cloud_ocr: GOOGLE_CLOUD_VISION_API_KEY not set")
        return []

    h, w = image.shape[:2] if image is not None else (0, 0)
    if h <= 0 or w <= 0:
        return []

    b64 = _image_to_base64(image)
    if not b64:
        logger.warning("google_cloud_ocr: image_to_base64 failed h=%d w=%d", h, w)
        return []

    url = f"{VISION_API_URL}?key={api_key}"
    key_suffix = api_key[-6:] if len(api_key) >= 6 else "***"
    payload_chars = len(b64)
    logger.info(
        "google_cloud_ocr: start request image=%dx%d b64_chars=%d key_suffix=%s",
        h,
        w,
        payload_chars,
        key_suffix,
    )
    host = urlparse(VISION_API_URL).hostname or "vision.googleapis.com"
    try:
        dns_addrs = socket.getaddrinfo(host, 443)
        resolved = sorted({addr[-1][0] for addr in dns_addrs if addr and addr[-1]})
        logger.info(
            "google_cloud_ocr: dns resolved host=%s ip_count=%d sample=%s",
            host,
            len(resolved),
            resolved[:3],
        )
    except Exception as e:
        logger.warning("google_cloud_ocr: dns resolve failed host=%s err=%r", host, e)

    body = {
        "requests": [
            {
                "image": {"content": b64},
                "features": [{"type": "TEXT_DETECTION"}],
            }
        ]
    }

    t0 = time.perf_counter()
    try:
        with httpx.Client(timeout=30.0) as client:
            r = client.post(url, json=body)
        r.raise_for_status()
        data = r.json()
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        logger.info(
            "google_cloud_ocr: http ok status=%d elapsed_ms=%.1f",
            r.status_code,
            elapsed_ms,
        )
    except httpx.HTTPStatusError as e:
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        logger.warning(
            "google_cloud_ocr: API error status=%s elapsed_ms=%.1f body=%s",
            e.response.status_code,
            elapsed_ms,
            e.response.text[:300],
        )
        return []
    except httpx.TimeoutException as e:
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        logger.warning(
            "google_cloud_ocr: timeout elapsed_ms=%.1f type=%s err=%r",
            elapsed_ms,
            type(e).__name__,
            e,
        )
        return []
    except httpx.ConnectError as e:
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        logger.warning(
            "google_cloud_ocr: connect_error elapsed_ms=%.1f err=%r",
            elapsed_ms,
            e,
        )
        return []
    except httpx.RequestError as e:
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        logger.warning(
            "google_cloud_ocr: request_error elapsed_ms=%.1f type=%s err=%r",
            elapsed_ms,
            type(e).__name__,
            e,
        )
        return []
    except Exception as e:
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        logger.warning(
            "google_cloud_ocr: request failed elapsed_ms=%.1f type=%s err=%r",
            elapsed_ms,
            type(e).__name__,
            e,
        )
        return []

    responses = data.get("responses") or []
    if not responses:
        logger.warning("google_cloud_ocr: empty responses payload_keys=%s", list(data.keys())[:10])
        return []

    resp = responses[0]
    if "error" in resp:
        logger.warning("google_cloud_ocr: %s", resp["error"])
        return []

    annotations = resp.get("textAnnotations") or []
    logger.info("google_cloud_ocr: annotations_count=%d", len(annotations))
    out: List[Tuple[List, str]] = []
    for ann in annotations:
        text = (ann.get("description") or "").strip()
        if not text or len(text) < 2:
            continue
        vertices = (ann.get("boundingPoly") or {}).get("vertices") or []
        if len(vertices) < 2:
            continue
        xs = [v.get("x", 0) for v in vertices]
        ys = [v.get("y", 0) for v in vertices]
        x1, y1 = min(xs), min(ys)
        x2, y2 = max(xs), max(ys)
        box_pts = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]
        out.append((box_pts, text))

    if len(out) > 1:
        out = out[1:]
    logger.info("google_cloud_ocr: extracted %d text blocks", len(out))
    return out

