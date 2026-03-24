"""Load image from file bytes - PNG/JPG or PDF first page (T013)."""
from __future__ import annotations

import logging

import cv2
import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

_PDF_AVAILABLE = False
_PDF_CONVERT_FN = None

try:
    from pdf2image import convert_from_bytes

    _PDF_AVAILABLE = True
    _PDF_CONVERT_FN = "pdf2image"
except ImportError:
    pass

if not _PDF_AVAILABLE:
    try:
        import fitz  # PyMuPDF

        _PDF_AVAILABLE = True
        _PDF_CONVERT_FN = "pymupdf"
    except ImportError:
        pass


def bytes_to_image(content: bytes, ext: str) -> np.ndarray:
    ext_lower = ext.lower()
    logger.info("image_loader: bytes_to_image ext=%s size=%d bytes", ext_lower, len(content))
    if ext_lower in ("png", "jpg", "jpeg"):
        arr = np.frombuffer(content, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("無法解碼圖片")
        logger.info("image_loader: decoded image shape=%s dtype=%s", img.shape, img.dtype)
        return img
    if ext_lower == "pdf":
        img = _pdf_first_page_to_image(content)
        logger.info("image_loader: PDF first page shape=%s", img.shape)
        return img
    raise ValueError(f"不支援的副檔名: {ext}")


def _pdf_first_page_to_image(content: bytes) -> np.ndarray:
    if not _PDF_AVAILABLE:
        raise ValueError("PDF 支援需要安裝 pdf2image 或 PyMuPDF")
    if _PDF_CONVERT_FN == "pdf2image":
        pages = convert_from_bytes(content, first_page=1, last_page=1, dpi=150)
        if not pages:
            raise ValueError("PDF 無有效頁面")
        pil_img = pages[0]
    else:
        doc = fitz.open(stream=content, filetype="pdf")
        if len(doc) == 0:
            doc.close()
            raise ValueError("PDF 無有效頁面")
        page = doc.load_page(0)
        mat = fitz.Matrix(2.0, 2.0)
        pix = page.get_pixmap(matrix=mat, alpha=False)
        pil_img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        doc.close()
    return _pil_to_bgr(pil_img)


def _pil_to_bgr(pil_img: Image.Image) -> np.ndarray:
    arr = np.array(pil_img)
    if len(arr.shape) == 2:
        return cv2.cvtColor(arr, cv2.COLOR_GRAY2BGR)
    return cv2.cvtColor(arr, cv2.COLOR_RGB2BGR)

