"""Pytest benchmarks for image_loader - bytes_to_image, PDF first page (T013)."""

import numpy as np
import pytest

from app.services.image_loader import bytes_to_image


def test_bytes_to_image_png(valid_png_bytes: bytes) -> None:
    """PNG bytes should decode to BGR numpy array."""
    img = bytes_to_image(valid_png_bytes, "png")
    assert img is not None
    assert isinstance(img, np.ndarray)
    assert img.dtype == np.uint8
    assert len(img.shape) == 3
    assert img.shape[2] == 3
    assert img.shape[:2] == (300, 300)


def test_bytes_to_image_jpeg(valid_png_bytes: bytes) -> None:
    """Support jpg/jpeg ext; use valid_png as content (filetype would catch mismatch in real flow)."""
    # For unit test we pass png bytes with jpeg ext - imdecode may still decode png bytes
    img = bytes_to_image(valid_png_bytes, "jpg")
    assert img is not None
    assert img.shape[2] == 3


def test_bytes_to_image_invalid_ext(valid_png_bytes: bytes) -> None:
    """Unsupported extension should raise ValueError."""
    with pytest.raises(ValueError, match="不支援的副檔名"):
        bytes_to_image(valid_png_bytes, "gif")
