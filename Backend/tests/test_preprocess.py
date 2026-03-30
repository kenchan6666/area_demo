"""Pytest benchmarks for preprocess service (§8)."""

import numpy as np
import pytest

from app.services.preprocess import preprocess


def test_preprocess_output_shape_equals_input(valid_png_bytes):
    """Output shape equals input shape."""
    import cv2
    img = cv2.imdecode(np.frombuffer(valid_png_bytes, np.uint8), cv2.IMREAD_COLOR)
    out = preprocess(img)
    assert out.shape[:2] == img.shape[:2]


def test_preprocess_output_is_binary(valid_png_bytes):
    """Output contains only 0 or 255."""
    import cv2
    img = cv2.imdecode(np.frombuffer(valid_png_bytes, np.uint8), cv2.IMREAD_COLOR)
    out = preprocess(img)
    unique = np.unique(out)
    assert set(unique) <= {0, 255}


def test_preprocess_output_dtype_uint8(valid_png_bytes):
    """Output dtype is uint8."""
    import cv2
    img = cv2.imdecode(np.frombuffer(valid_png_bytes, np.uint8), cv2.IMREAD_COLOR)
    out = preprocess(img)
    assert out.dtype == np.uint8


def test_preprocess_deterministic(valid_png_bytes):
    """Same input yields same output."""
    import cv2
    img = cv2.imdecode(np.frombuffer(valid_png_bytes, np.uint8), cv2.IMREAD_COLOR)
    a = preprocess(img)
    b = preprocess(img)
    np.testing.assert_array_equal(a, b)


def test_preprocess_handles_grayscale(valid_png_bytes):
    """Handles grayscale input."""
    import cv2
    img = cv2.imdecode(np.frombuffer(valid_png_bytes, np.uint8), cv2.IMREAD_COLOR)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    out = preprocess(gray)
    assert out.shape == gray.shape
    assert out.dtype == np.uint8
