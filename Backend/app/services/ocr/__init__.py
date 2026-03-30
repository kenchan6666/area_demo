"""OCR-related service group."""

from app.services.ocr.google_cloud import run_google_cloud_ocr
from app.services.ocr.provider import get_ocr_provider_instance

__all__ = [
    "run_google_cloud_ocr",
    "get_ocr_provider_instance",
]

