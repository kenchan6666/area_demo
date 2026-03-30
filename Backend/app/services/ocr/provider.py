"""OCR Provider 抽象 — 可切換 current / google_cloud。"""
from __future__ import annotations

from typing import Protocol

from shapely.geometry import Polygon

from app.services.ocr.types import OcrCandidate


class OcrProvider(Protocol):
    """OCR provider 介面。"""

    def read_room_area_labels(self, image, polygons: list[Polygon]) -> list[OcrCandidate]:
        ...

    def read_room_dimensions(self, image, polygons: list[Polygon]) -> list[OcrCandidate]:
        ...

    def read_scale_labels(self, image) -> list[OcrCandidate]:
        ...

    def read_room_names(self, image) -> list[OcrCandidate]:
        ...


def _box_to_xyxy(box: list) -> list[float]:
    """[[x,y],...] -> [x1,y1,x2,y2]."""
    if not box or len(box) < 2:
        return [0.0, 0.0, 0.0, 0.0]
    xs = [float(p[0]) for p in box]
    ys = [float(p[1]) for p in box]
    return [min(xs), min(ys), max(xs), max(ys)]


class CurrentOcrProvider:
    """包裝現有 ocr_scale 邏輯的 provider。_run_ocr 回傳 List[Tuple[List, str]]。"""

    def read_room_area_labels(self, image, polygons: list[Polygon]) -> list[OcrCandidate]:
        from app.services.ocr_scale import run_ocr

        boxes = run_ocr(image)
        out: list[OcrCandidate] = []
        for box_pts, txt in boxes:
            txt = (txt or "").strip()
            if not txt:
                continue
            low = txt.lower()
            if any(c.isdigit() for c in txt) and any(u in low for u in ("sqft", "sq ft", "m²", "m2", "坪", "sf")):
                out.append(OcrCandidate(text=txt, bbox=_box_to_xyxy(box_pts), confidence=0.7, type="area"))
        return out

    def read_room_dimensions(self, image, polygons: list[Polygon]) -> list[OcrCandidate]:
        from app.services.ocr_scale import run_ocr

        boxes = run_ocr(image)
        out: list[OcrCandidate] = []
        for box_pts, txt in boxes:
            txt = (txt or "").strip()
            if not txt:
                continue
            low = txt.lower()
            if "x" in low and any(c.isdigit() for c in txt):
                out.append(OcrCandidate(text=txt, bbox=_box_to_xyxy(box_pts), confidence=0.7, type="dimension"))
        return out

    def read_scale_labels(self, image) -> list[OcrCandidate]:
        from app.services.ocr_scale import extract_scale_from_ocr_boxes, run_ocr

        boxes = run_ocr(image)
        scale_val = extract_scale_from_ocr_boxes(image, boxes)
        out: list[OcrCandidate] = []
        for box_pts, txt in boxes:
            txt = (txt or "").strip()
            if not txt or scale_val is None:
                continue
            low = txt.lower()
            if "ft" in low or "m" in low or '"' in txt or "'" in txt:
                out.append(OcrCandidate(text=txt, bbox=_box_to_xyxy(box_pts), confidence=0.7, type="scale"))
        return out

    def read_room_names(self, image) -> list[OcrCandidate]:
        from app.services.ocr_scale import run_ocr

        boxes = run_ocr(image)
        out: list[OcrCandidate] = []
        for box_pts, txt in boxes:
            txt = (txt or "").strip()
            if not txt or len(txt) < 2:
                continue
            if txt.replace(".", "").replace("/", "").replace("-", "").replace(" ", "").isdigit():
                continue
            low = txt.lower()
            if any(u in low for u in ("sqft", "sq ft", "m²", "m2", "sf")):
                continue
            if any(c in low for c in ["x ", "'", '"']) and any(c.isdigit() for c in txt):
                continue
            out.append(OcrCandidate(text=txt, bbox=_box_to_xyxy(box_pts), confidence=0.7, type="room_name"))
        return out


def get_ocr_provider_instance():
    """依 config 回傳當前 OCR provider。"""
    return CurrentOcrProvider()

