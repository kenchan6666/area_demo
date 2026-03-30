"""OCR scale calibration + room labels - EasyOCR 首要，PaddleOCR 備援 (Constitution §2)."""
from __future__ import annotations

import logging
import os
import re

logger = logging.getLogger(__name__)

# PaddleOCR: ASCII path + disable OneDNN to avoid CPU inference errors on Windows
# Must set BEFORE first paddleocr/paddle import
if "PADDLE_OCR_BASE_DIR" not in os.environ and "PADDLEOCR_HOME" not in os.environ:
    _drive = os.environ.get("SystemDrive", "C")
    _base = os.path.join(_drive + os.sep if not _drive.endswith(os.sep) else _drive, ".paddleocr")
    os.environ["PADDLE_OCR_BASE_DIR"] = _base
    os.environ["PADDLEOCR_HOME"] = _base
    os.makedirs(_base, exist_ok=True)
# Disable OneDNN/MKLDNN - avoids "OneDnnContext does not have the input Filter" on some CPUs
os.environ.setdefault("FLAGS_use_mkldnn", "0")
os.environ.setdefault("FLAGS_use_onednn", "0")

from typing import List, Tuple

import cv2
import numpy as np
from shapely.geometry import Polygon

from app.core.config import get_room_name_max_dist_ratio
from app.services.ocr.provider import get_ocr_provider_instance
from app.services.naming.matcher import match_room_names

# Fallback when no scale text found (pixels per ft) - 僅在允許 fallback 時使用
DEFAULT_PIXELS_PER_FT = 50.0


class ScaleNotFoundError(Exception):
    """OCR 無法辨識比例尺且使用者未提供 pixels_per_ft 時拋出 (FR-003)。"""

# --- 建築平面圖領域知識：非房間標註（不作為房間名匹配）---
# BRH=窗台高度 (Brüstungshöhe), BPH=parapet, Stg=樓梯, 尺寸字串
# See specs/001-floorplan-full-build/architecture-floor-plan-domain.md
_NON_ROOM_PATTERNS = (
    r"\bBRH\b",
    r"\bBPH\b",
    r"\bBRH\.?\s*\d",
    r"\bBPH\.?\s*\d",
    r"\d+\.\d+\s*/\s*\d+\.?\d*",  # 17.5/27.7
    r"\bStg\.?\b",
    r"\d+[-]?\s*Stg",
    r"\bCL\b",
    r"\bFFL\b",
    r"\bFCL\b",
    r"\bREF\b",
    r"\bWH\b",
)
_NON_ROOM_RE = re.compile("|".join(f"({p})" for p in _NON_ROOM_PATTERNS), re.I)


def extract_room_names(
    image: np.ndarray,
    polygons: List[Polygon],
) -> tuple[List[str], List[str]]:
    """
    OCR 只讀房間名。不讀比例尺（比例由前端 manual_scale 傳入）。
    先 text_validator 過濾，再 room_name_match；無法可靠匹配則回退 Room 1 / Room 2 / ...

    Returns:
        (names, ocr_detected_labels): names 為各 polygon 匹配到的名稱；
        ocr_detected_labels 為 OCR 偵測到的所有房間標籤（供比對用）。
    """
    if image is None or image.size == 0:
        raise ValueError("Image is empty")
    if polygons is None:
        raise ValueError("polygons is None")
    h, w = image.shape[:2]
    logger.info("ocr_scale: extract_room_names start image=%dx%d polygons=%d", h, w, len(polygons))
    provider = get_ocr_provider_instance()
    logger.info("ocr_scale: provider=%s", type(provider).__name__)
    name_candidates = provider.read_room_names(image)
    logger.info("ocr_scale: raw_name_candidates=%d", len(name_candidates))
    ocr_boxes = _ocr_candidates_to_boxes(name_candidates)
    logger.info("ocr_scale: ocr_boxes_after_convert=%d", len(ocr_boxes))
    ocr_boxes = _augment_living_dining_phrase(ocr_boxes, h, w)
    ocr_boxes = _augment_compound_room_phrases(ocr_boxes, h, w)
    logger.info("ocr_scale: ocr_boxes_after_augment=%d", len(ocr_boxes))
    ocr_detected_labels = [txt for _, txt in ocr_boxes]
    names = match_room_names(
        polygons, ocr_boxes, (h, w), ratio=get_room_name_max_dist_ratio()
    )
    matched = sum(1 for n in names if n and not n.startswith("Room "))
    logger.info("ocr_scale: extract_room_names done names_matched=%d/%d names=%s ocr_labels=%s", matched, len(names), names[:5] if len(names) > 5 else names, ocr_detected_labels)
    return names, ocr_detected_labels


def extract_scale_and_names(
    image: np.ndarray,
    polygons: List[Polygon],
    pixels_per_ft_override: float | None = None,
) -> Tuple[float | None, List[str]]:
    """
    比例尺由前端傳入（manual_scale/pixels_per_ft），不再 OCR 讀取。
    僅用 OCR 讀取房間名。若 pixels_per_ft_override 未提供，回傳 scale=None。
    """
    if image is None or image.size == 0:
        raise ValueError("Image is empty")
    if polygons is None:
        raise ValueError("polygons is None")
    h, w = image.shape[:2]
    logger.info("ocr_scale: extract_scale_and_names start (scale=manual_only) image=%dx%d polygons=%d override=%s", h, w, len(polygons), pixels_per_ft_override)
    names, _ = extract_room_names(image, polygons)
    scale_val = pixels_per_ft_override if (pixels_per_ft_override is not None and pixels_per_ft_override > 0) else None
    if scale_val is not None:
        logger.info("ocr_scale: extract_scale_and_names scale=%.2f (from frontend) names=%s", scale_val, names[:5] if len(names) > 5 else names)
    else:
        logger.info("ocr_scale: extract_scale_and_names scale=None (no manual_scale) names=%s", names[:5] if len(names) > 5 else names)
    return scale_val, names


def _norm_living(t: str) -> bool:
    """判定是否為 LIVING 相關標籤（含 LIVING ROOM 等變體）。"""
    u = (t or "").strip().upper()
    return u == "LIVING" or u == "LIVING ROOM" or (u.startswith("LIVING") and len(u) <= 20)


def _norm_dining(t: str) -> bool:
    """判定是否為 DINING 相關標籤。"""
    u = (t or "").strip().upper()
    return u == "DINING" or u == "DINING ROOM" or (u.startswith("DINING") and len(u) <= 20)


def _augment_living_dining_phrase(
    ocr_boxes: List[Tuple[List, str]], h: int, w: int
) -> List[Tuple[List, str]]:
    """當同時有 LIVING 與 DINING 且距離近時，新增 LIVING & DINING 合成項供匹配。"""
    living: Tuple[List, str] | None = None
    dining: Tuple[List, str] | None = None
    for box_pts, txt in ocr_boxes:
        t = (txt or "").strip()
        if _norm_living(t):
            living = (box_pts, "LIVING")
        elif _norm_dining(t):
            dining = (box_pts, "DINING")
    if living and dining:
        max_dist = 0.15 * (h * h + w * w) ** 0.5

        def _center(pts: List) -> Tuple[float, float]:
            if not pts or len(pts) < 2:
                return (0.0, 0.0)
            xs = [float(p[0]) for p in pts]
            ys = [float(p[1]) for p in pts]
            return ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)

        l_cx, l_cy = _center(living[0])
        d_cx, d_cy = _center(dining[0])
        dist = ((l_cx - d_cx) ** 2 + (l_cy - d_cy) ** 2) ** 0.5
        if dist < max_dist:
            mid_x = (l_cx + d_cx) / 2
            mid_y = (l_cy + d_cy) / 2
            half = 30
            synth_box = [
                [mid_x - half, mid_y - half],
                [mid_x + half, mid_y - half],
                [mid_x + half, mid_y + half],
                [mid_x - half, mid_y + half],
            ]
            ocr_boxes = list(ocr_boxes) + [(synth_box, "LIVING & DINING")]
    return ocr_boxes


def _norm_token(t: str) -> str:
    """Normalize OCR token for phrase reconstruction."""
    u = (t or "").strip().upper()
    u = re.sub(r"[\.\,\;\:]+", "", u)
    u = re.sub(r"\s+", " ", u).strip()
    return u


def _box_center(pts: List) -> Tuple[float, float]:
    if not pts or len(pts) < 2:
        return (0.0, 0.0)
    xs = [float(p[0]) for p in pts]
    ys = [float(p[1]) for p in pts]
    return ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)


def _synth_box_from_boxes(boxes: List[List], half: float = 26.0) -> List[List[float]]:
    centers = [_box_center(b) for b in boxes]
    if not centers:
        return [[0.0, 0.0], [0.0, 0.0], [0.0, 0.0], [0.0, 0.0]]
    mx = sum(c[0] for c in centers) / len(centers)
    my = sum(c[1] for c in centers) / len(centers)
    return [
        [mx - half, my - half],
        [mx + half, my - half],
        [mx + half, my + half],
        [mx - half, my + half],
    ]


def _augment_compound_room_phrases(
    ocr_boxes: List[Tuple[List, str]], h: int, w: int
) -> List[Tuple[List, str]]:
    """
    Reconstruct split OCR tokens into compound room labels.
    Examples:
      MASTER + BED (+ RM) -> MASTER BED RM
      BED + RM            -> BED RM
      BATH + RM           -> BATH RM
    """
    if not ocr_boxes:
        return ocr_boxes
    diag = (h * h + w * w) ** 0.5
    max_pair_dist = 0.12 * diag

    def _dist(a: List, b: List) -> float:
        ax, ay = _box_center(a)
        bx, by = _box_center(b)
        return ((ax - bx) ** 2 + (ay - by) ** 2) ** 0.5

    norm_items = [(_norm_token(txt), box, txt) for box, txt in ocr_boxes]
    existing = {n for n, _, _ in norm_items}
    appended: List[Tuple[List, str]] = []

    masters = [(i, b) for i, (n, b, _) in enumerate(norm_items) if n == "MASTER"]
    beds = [(i, b) for i, (n, b, _) in enumerate(norm_items) if n == "BED"]
    baths = [(i, b) for i, (n, b, _) in enumerate(norm_items) if n == "BATH"]
    rms = [(i, b) for i, (n, b, _) in enumerate(norm_items) if n == "RM"]

    # MASTER BED RM
    if "MASTER BED RM" not in existing:
        for _, m_box in masters:
            near_beds = [(bi, b_box) for bi, b_box in beds if _dist(m_box, b_box) <= max_pair_dist]
            if not near_beds:
                continue
            bi, b_box = min(near_beds, key=lambda x: _dist(m_box, x[1]))
            near_rms = [(ri, r_box) for ri, r_box in rms if _dist(r_box, b_box) <= max_pair_dist]
            if near_rms:
                _, r_box = min(near_rms, key=lambda x: _dist(x[1], b_box))
                synth_box = _synth_box_from_boxes([m_box, b_box, r_box], half=30.0)
            else:
                synth_box = _synth_box_from_boxes([m_box, b_box], half=30.0)
            appended.append((synth_box, "MASTER BED RM"))
            break

    # BED RM
    if "BED RM" not in existing:
        for _, b_box in beds:
            near_rms = [(ri, r_box) for ri, r_box in rms if _dist(b_box, r_box) <= max_pair_dist]
            if not near_rms:
                continue
            _, r_box = min(near_rms, key=lambda x: _dist(b_box, x[1]))
            synth_box = _synth_box_from_boxes([b_box, r_box], half=24.0)
            appended.append((synth_box, "BED RM"))
            break

    # BATH RM
    if "BATH RM" not in existing:
        for _, bath_box in baths:
            near_rms = [(ri, r_box) for ri, r_box in rms if _dist(bath_box, r_box) <= max_pair_dist]
            if not near_rms:
                continue
            _, r_box = min(near_rms, key=lambda x: _dist(bath_box, x[1]))
            synth_box = _synth_box_from_boxes([bath_box, r_box], half=24.0)
            appended.append((synth_box, "BATH RM"))
            break

    return list(ocr_boxes) + appended


def _ocr_candidates_to_boxes(candidates: list) -> List[Tuple[List, str]]:
    """OcrCandidate 轉為 ([[x,y],...], text) 格式供 match_room_names / _extract_scale 使用。"""
    from app.services.ocr.types import OcrCandidate

    out: List[Tuple[List, str]] = []
    for c in candidates:
        if not hasattr(c, "bbox") or not hasattr(c, "text"):
            continue
        bbox = getattr(c, "bbox", None) or []
        if len(bbox) >= 4:
            x1, y1, x2, y2 = float(bbox[0]), float(bbox[1]), float(bbox[2]), float(bbox[3])
            pts = [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]
        else:
            pts = [[0, 0], [0, 0], [0, 0], [0, 0]]
        out.append((pts, (getattr(c, "text", None) or "").strip()))
    return out


def run_ocr(image: np.ndarray) -> List[Tuple[List, str]]:
    """
    Run OCR; public for ocr_provider / label_seed.
    OCR_PROVIDER=google_cloud 時使用 Google Vision，否則 EasyOCR。
    """
    from app.core.config import get_ocr_provider

    if get_ocr_provider() == "google_cloud":
        from app.services.ocr.google_cloud import run_google_cloud_ocr

        return run_google_cloud_ocr(image)
    return _run_ocr(image)


def _run_ocr(image: np.ndarray) -> List[Tuple[List, str]]:
    """Run OCR; EasyOCR 首要，PaddleOCR 備援（避免 Paddle OneDNN 錯誤）。"""
    # Try EasyOCR first (avoids Paddle OneDNN issues on Windows, more stable)
    try:
        import easyocr

        reader = easyocr.Reader(["en", "ch_sim"], gpu=False, verbose=False)
        raw = reader.readtext(image)
        out: List[Tuple[List, str]] = []
        for item in raw:
            if len(item) >= 2:
                box, text = item[0], item[1]
                if text and str(text).strip():
                    pts = [[float(p[0]), float(p[1])] for p in box]
                    out.append((pts, str(text).strip()))
        return out
    except (ImportError, RuntimeError):
        pass

    # Fallback to PaddleOCR
    try:
        from paddleocr import PaddleOCR

        ocr = PaddleOCR(use_angle_cls=False, lang="en", show_log=False)
        result = ocr.ocr(image, cls=False)
        if not result or result[0] is None:
            return []
        out = []
        for line in result[0]:
            if line and len(line) >= 2:
                box, (text, _) = line[0], line[1]
                if text and text.strip():
                    out.append(([[float(p[0]), float(p[1])] for p in box], text.strip()))
        return out
    except (ImportError, RuntimeError):
        raise ImportError(
            "OCR 需要安裝 easyocr 或 paddleocr。建議: poetry add easyocr paddleocr"
        ) from None


def _parse_dimension_value(text: str) -> float | None:
    """Parse ft value from dimension text: 10, 10', 8.5, 8'-0\", etc."""
    if not text or not text.strip():
        return None
    # Match leading number (integer or decimal)
    m = re.search(r"(\d+\.?\d*)", text.strip())
    if not m:
        return None
    try:
        val = float(m.group(1))
        return val if val > 0 else None
    except ValueError:
        return None


def extract_scale_from_ocr_boxes(
    image: np.ndarray, ocr_boxes: List[Tuple[List, str]]
) -> float | None:
    """Public API for OCR provider. Extract pixels_per_ft from dimension lines."""
    return _extract_scale_from_dimension_lines(image, ocr_boxes)


def _extract_scale_from_dimension_lines(
    image: np.ndarray, ocr_boxes: List[Tuple[List, str]]
) -> float | None:
    """
    Extract pixels_per_ft from dimension lines near OCR text (US3).
    Uses HoughLinesP to find lines near dimension annotations; ratio = line_length_px / value_ft.
    Returns None when no reliable dimension line found.
    """
    if image is None or image.size == 0:
        return None
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
    h, w = gray.shape[:2]
    best_ratio = None

    for box, text in ocr_boxes:
        value_ft = _parse_dimension_value(text)
        if value_ft is None or value_ft <= 0:
            continue
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        x1, x2 = int(max(0, min(xs) - 30)), int(min(w, max(xs) + 30))
        y1, y2 = int(max(0, min(ys) - 30)), int(min(h, max(ys) + 30))
        if x2 <= x1 + 10 or y2 <= y1 + 10:
            continue
        roi = gray[y1:y2, x1:x2]
        roi_bin = cv2.adaptiveThreshold(
            roi, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 11, 2
        )
        lines = cv2.HoughLinesP(
            roi_bin, 1, np.pi / 180, 50, minLineLength=15, maxLineGap=8
        )
        if lines is None:
            continue
        best_len = 0.0
        for line in lines:
            xa, ya, xb, yb = line[0]
            dx, dy = abs(xb - xa), abs(yb - ya)
            if dy <= 4:  # horizontal
                ln = dx
            elif dx <= 4:  # vertical
                ln = dy
            else:
                continue
            if ln > best_len:
                best_len = ln
        if best_len < 10:
            continue
        ratio = best_len / value_ft
        if 5 < ratio < 500 and (best_ratio is None or 10 < ratio < 200):
            best_ratio = ratio
    return float(best_ratio) if best_ratio is not None else None


