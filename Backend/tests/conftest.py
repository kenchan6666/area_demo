"""Pytest fixtures for floor plan analyzer tests."""
import io

import pytest
from PIL import Image


@pytest.fixture
def valid_png_bytes() -> bytes:
    """Create a minimal valid PNG (300x300) for testing."""
    img = Image.new("RGB", (300, 300), color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture
def small_png_bytes() -> bytes:
    """Create a small PNG (100x100) that fails dimension check."""
    img = Image.new("RGB", (100, 100), color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


@pytest.fixture
def invalid_bytes() -> bytes:
    """Bytes that are not a valid image or PDF."""
    return b"not an image or pdf content"
