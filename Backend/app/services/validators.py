"""File validation: content-type, magic bytes, file size, dimensions (FR-013)."""
from __future__ import annotations

import io
from typing import BinaryIO

import filetype
from PIL import Image

# Max 20MB (FR-006)
MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024
# Min dimensions (FR-013)
MIN_WIDTH = 300
MIN_HEIGHT = 300

ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg", "application/pdf"}
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "pdf"}


class ValidationError(Exception):
    """Raised when file validation fails."""

    def __init__(self, detail: str) -> None:
        self.detail = detail
        super().__init__(detail)


def validate_upload(file_content: bytes, content_type: str | None, filename: str = "") -> None:
    """
    Validate uploaded file before processing.
    Raises ValidationError on failure.
    Checks: content-type, magic bytes, file size, dimensions (≥300×300).
    """
    # 1. File size
    if len(file_content) > MAX_FILE_SIZE_BYTES:
        raise ValidationError(
            f"檔案超過 20MB 限制 (當前: {len(file_content) / (1024*1024):.2f} MB)"
        )
    if len(file_content) == 0:
        raise ValidationError("檔案為空")

    # 2. Magic bytes (filetype)
    kind = filetype.guess(file_content)
    if kind is None:
        raise ValidationError("無法辨識檔案格式，請上傳 PNG、JPG 或 PDF")
    ext = kind.extension.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(
            f"不支援的檔案格式 ({ext})，僅支援 PNG、JPG、PDF"
        )

    # 3. Content-type (if provided)
    if content_type:
        ct_clean = content_type.split(";")[0].strip().lower()
        if ct_clean not in ALLOWED_CONTENT_TYPES and ct_clean != "image/jpg":
            raise ValidationError(
                f"Content-Type 不符 ({content_type})，僅支援 image/png、image/jpeg、application/pdf"
            )

    # 4. Dimensions
    try:
        if ext == "pdf":
            _validate_pdf_dimensions(file_content)
        else:
            _validate_image_dimensions(file_content)
    except ValidationError:
        raise
    except Exception as e:
        raise ValidationError(
            f"無法讀取圖片或 PDF 尺寸: {e!s}，請確認檔案格式正確且解析度 ≥ {MIN_WIDTH}×{MIN_HEIGHT} px"
        ) from e


def _validate_image_dimensions(content: bytes) -> None:
    """Check image dimensions ≥ 300×300."""
    img = Image.open(io.BytesIO(content))
    w, h = img.size
    if w < MIN_WIDTH or h < MIN_HEIGHT:
        raise ValidationError(
            f"檔案格式錯誤或解析度太低 (<{MIN_WIDTH}×{MIN_HEIGHT} px)，當前: {w}×{h}"
        )


def _validate_pdf_dimensions(content: bytes) -> None:
    """Check PDF first page dimensions ≥ 300×300 after render."""
    try:
        from pdf2image import convert_from_bytes
    except ImportError:
        # Fallback: if pdf2image not available, skip dimension check for PDF
        return
    pages = convert_from_bytes(content, first_page=1, last_page=1, dpi=72)
    if not pages:
        raise ValidationError("PDF 無有效頁面")
    img = pages[0]
    w, h = img.size
    if w < MIN_WIDTH or h < MIN_HEIGHT:
        raise ValidationError(
            f"PDF 第一頁解析度太低 (<{MIN_WIDTH}×{MIN_HEIGHT} px)，當前: {w}×{h}"
        )
