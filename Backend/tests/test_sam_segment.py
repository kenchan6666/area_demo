"""Pytest benchmarks for sam_segment service (§8)."""

from unittest.mock import MagicMock, patch

import numpy as np
import pytest

from app.services.sam_segment import segment_rooms


def test_segment_rooms_with_mocked_sam() -> None:
    """Unit test with mocked SAM - returns list of masks."""
    fake_mask = (np.random.rand(64, 64) > 0.5).astype(np.uint8) * 255
    mock_mask_obj = MagicMock()
    mock_mask_obj.cpu.return_value.numpy.return_value = fake_mask

    mock_result = MagicMock()
    mock_result.masks = MagicMock()
    mock_result.masks.data = [mock_mask_obj]

    mock_model_class = MagicMock()
    mock_model_class.return_value = MagicMock(return_value=[mock_result])

    with patch("ultralytics.SAM", mock_model_class):
        inp = np.zeros((64, 64), dtype=np.uint8)
        inp[16:48, 16:48] = 255
        masks = segment_rooms(inp)
    assert isinstance(masks, list)
    assert len(masks) == 1
    assert masks[0].shape == fake_mask.shape


def test_segment_rooms_rejects_empty() -> None:
    """Empty input should raise ValueError."""
    with pytest.raises(ValueError, match="empty"):
        segment_rooms(np.array([]))
    with pytest.raises(ValueError, match="empty"):
        segment_rooms(np.zeros((0, 0)))


def test_segment_rooms_rejects_none() -> None:
    """None input should raise ValueError."""
    with pytest.raises((ValueError, TypeError)):
        segment_rooms(None)  # type: ignore


@pytest.mark.slow
def test_segment_rooms_returns_masks(valid_png_bytes: bytes) -> None:
    """
    Integration test: valid preprocessed input -> list of masks.
    Marked slow: downloads sam2_b.pt and runs inference.
    Skip with: pytest -m "not slow"
    """
    import cv2
    from app.services.preprocess import preprocess

    arr = np.frombuffer(valid_png_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    preprocessed = preprocess(img)
    masks = segment_rooms(preprocessed)
    assert isinstance(masks, list)
    for m in masks:
        assert isinstance(m, np.ndarray)
        assert m.dtype in (np.uint8, np.float32, np.bool_)
        assert len(m.shape) == 2
