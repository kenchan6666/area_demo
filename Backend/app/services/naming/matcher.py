"""Three-tier room name matching: in_polygon → within_distance → Room N (US4)."""
from __future__ import annotations

import logging
import re
from typing import List, Tuple

from shapely.geometry import Point, Polygon

logger = logging.getLogger(__name__)

# Non-room patterns (BRH, BPH, dimensions, etc.) - from ocr_scale
_NON_ROOM_PATTERNS = (
    r"\bBRH\b",
    r"\bBPH\b",
    r"\bStg\.?\b",
    r"\d+[-]?\s*Stg",
    r"\bCL\b",
    r"\bFFL\b",
    r"\bFCL\b",
    r"\bREF\b",
    r"\bWH\b",
)
_NON_ROOM_RE = re.compile("|".join(f"({p})" for p in _NON_ROOM_PATTERNS), re.I)


def _is_scale_text(t: str) -> bool:
    t = (t or "").lower()
    return "ft" in t or "'" in t or (len(t) <= 3 and "x" in t)


def _is_likely_dimension(t: str) -> bool:
    """Reject dimension-like text (8, 10', 8.5) not room labels."""
    if not t or len(t) > 12:
        return False
    t = t.strip().strip(' "\'`\\-\t\n\r')
    if not t:
        return True
    if t.isdigit() and len(t) <= 5:
        return True
    if re.match(r"^\d+\.?\d*$", t):
        return True
    if re.match(r"^\d+['\"\-\s]+", t) and len(t) <= 8:
        return True
    return False


def _sanitize_room_name(t: str) -> str | None:
    """Return cleaned room name or None if not valid."""
    if not t or not t.strip():
        return None
    s = t.strip().strip('"\'').strip()
    if not s or _is_scale_text(s) or _is_likely_dimension(s):
        return None
    if _NON_ROOM_RE.search(s):
        return None
    return s


def _ocr_box_center(box: List) -> Tuple[float, float]:
    """Center of OCR box [[x,y],...]."""
    xs = [p[0] for p in box]
    ys = [p[1] for p in box]
    return ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)


def match_room_names(
    polygons: List[Polygon],
    ocr_boxes: List[Tuple[List, str]],
    image_hw: Tuple[int, int],
    ratio: float = 0.05,
) -> List[str]:
    """
    Three-tier room name matching (US4).

    Tier 1: OCR text center inside polygon → direct match
    Tier 2: Nearest OCR within max_dist (= ratio * image diagonal) → fallback
    Tier 3: Beyond max_dist → Room N

    Args:
        polygons: List of room polygons
        ocr_boxes: List of (box_points, text) from OCR
        image_hw: (height, width)
        ratio: ROOM_NAME_MAX_DIST_RATIO, default 0.05

    Returns:
        List of room names, one per polygon
    """
    h, w = image_hw[0], image_hw[1]
    max_dist = ratio * (h * h + w * w) ** 0.5

    names: List[str] = []
    used_ocr_indices: set[int] = set()
    valid_ocr = [(box, text) for box, text in ocr_boxes if text and text.strip()]
    logger.info(
        "room_name_match: start polygons=%d ocr_boxes=%d valid_ocr=%d ratio=%.4f max_dist=%.2f",
        len(polygons),
        len(ocr_boxes),
        len(valid_ocr),
        ratio,
        max_dist,
    )
    fallback_count = 0
    sanitized_reject_count = 0

    for i, poly in enumerate(polygons):
        if poly.is_empty or not poly.is_valid:
            names.append(f"Room {i + 1}")
            fallback_count += 1
            continue

        best_text = None
        best_dist = float("inf")  # ranking distance
        best_idx = -1
        best_gate_dist = float("inf")
        best_inside = False

        for idx, (box, text) in enumerate(valid_ocr):
            ox, oy = _ocr_box_center(box)
            text_pt = Point(ox, oy)

            if poly.contains(text_pt) or poly.boundary.distance(text_pt) < 1e-6:
                d = 0.0  # Tier 1: OCR center inside polygon
                gate_dist = 0.0
                inside = True
            else:
                # Tier 2: use polygon-to-text distance for both ranking and gate.
                # This avoids false Room N fallback on irregular/elongated polygons
                # where centroid can be far from the closest label.
                d = poly.distance(text_pt)
                gate_dist = d
                inside = False
            # Prefer unused OCR label to avoid one label being consumed by many polygons.
            if idx in used_ocr_indices:
                d += max_dist

            if d < best_dist:
                best_dist = d
                best_text = text
                best_idx = idx
                best_gate_dist = gate_dist
                best_inside = inside

        # Tier 1 or 2: use match if within max_dist; Tier 3: Room N
        if best_text and (best_inside or best_gate_dist < max_dist):
            cleaned = _sanitize_room_name(best_text)
            if cleaned:
                from app.services.naming.validator import is_valid_room_name
                if not is_valid_room_name(cleaned):
                    cleaned = None
            if cleaned:
                names.append(cleaned)
                if best_idx >= 0:
                    used_ocr_indices.add(best_idx)
            else:
                names.append(f"Room {i + 1}")
                fallback_count += 1
                sanitized_reject_count += 1
        else:
            names.append(f"Room {i + 1}")
            fallback_count += 1

    logger.info(
        "room_name_match: done matched=%d fallback=%d sanitized_reject=%d used_ocr=%d",
        len(names) - fallback_count,
        fallback_count,
        sanitized_reject_count,
        len(used_ocr_indices),
    )
    return names
