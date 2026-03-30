"""Pytest benchmarks for ocr_scale service (§8)."""

from unittest.mock import MagicMock, patch

import numpy as np
import pytest
from shapely.geometry import Polygon

from app.services.ocr_scale import extract_scale_and_names


def test_extract_scale_and_names_rejects_empty_image() -> None:
    """Empty image should raise ValueError."""
    with pytest.raises(ValueError, match="empty"):
        extract_scale_and_names(np.array([]), [])
    with pytest.raises(ValueError, match="empty"):
        extract_scale_and_names(np.zeros((0, 0)), [])


def test_extract_scale_and_names_rejects_none_polygons() -> None:
    """None polygons should raise ValueError."""
    with pytest.raises(ValueError, match="polygons"):
        extract_scale_and_names(np.zeros((100, 100, 3)), None)  # type: ignore


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_returns_tuple(mock_run: MagicMock) -> None:
    """Returns (pixels_per_ft, room_names) with correct lengths."""
    mock_run.return_value = []  # No OCR text -> default scale, Room N names
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    scale, names = extract_scale_and_names(img, [poly])
    assert scale == 50.0  # DEFAULT_PIXELS_PER_FT
    assert names == ["Room 1"]
    assert len(names) == 1


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_uses_override_when_provided(mock_run: MagicMock) -> None:
    """When pixels_per_ft_override > 0, use it instead of OCR scale."""
    mock_run.return_value = []
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    scale, names = extract_scale_and_names(img, [poly], pixels_per_ft_override=80.0)
    assert scale == 80.0
    assert names == ["Room 1"]


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_room_names_length_matches_polygons(
    mock_run: MagicMock,
) -> None:
    """Room names count must match polygon count."""
    mock_run.return_value = []  # No OCR -> Room 1, Room 2
    poly1 = Polygon([(0, 0), (5, 0), (5, 5), (0, 5)])
    poly2 = Polygon([(10, 10), (20, 10), (20, 20), (10, 20)])
    img = np.zeros((50, 50, 3), dtype=np.uint8)
    _, names = extract_scale_and_names(img, [poly1, poly2])
    assert len(names) == 2
    assert names[0] == "Room 1" and names[1] == "Room 2"


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_sanitizes_ocr_artifacts(mock_run: MagicMock) -> None:
    """Dimension text (8) and trailing quotes (1/2 Bath") become Room N / cleaned."""
    # Box at (5,5)-(15,15): centroid inside -> matched. "8" rejected, "1/2 Bath"" cleaned
    mock_run.return_value = [
        ([[5, 5], [15, 5], [15, 15], [5, 15]], "8"),
        ([[5, 5], [15, 5], [15, 15], [5, 15]], '1/2 Bath"'),
        ([[20, 20], [30, 20], [30, 30], [20, 30]], "Formal Living"),
    ]
    poly1 = Polygon([(8, 8), (12, 8), (12, 12), (8, 12)])  # centroid in first box
    poly2 = Polygon([(22, 22), (28, 22), (28, 28), (22, 28)])  # centroid in third box
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    _, names = extract_scale_and_names(img, [poly1, poly2])
    assert "8" not in names
    assert '1/2 Bath"' not in names
    assert names[0] in ("1/2 Bath", "Formal Living", "Room 1")  # "8" skipped, prefer "1/2 Bath"
    assert names[1] == "Formal Living"


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_sanitizes_ocr_artifacts(mock_run: MagicMock) -> None:
    """Dimension text (8) and trailing quotes (1/2 Bath"") are sanitized; use Room N for invalid."""
    # Boxes: poly1 centroid (5,5) inside box1 "8" -> reject dimension -> Room 1
    #        poly2 centroid (15,15) inside box2 "1/2 Bath"" -> strip quotes -> 1/2 Bath
    box1 = [[0, 0], [10, 0], [10, 10], [0, 10]]  # contains (5,5)
    box2 = [[10, 10], [20, 10], [20, 20], [10, 20]]  # contains (15,15)
    mock_run.return_value = [(box1, "8"), (box2, '1/2 Bath""')]
    poly1 = Polygon([(2, 2), (8, 2), (8, 8), (2, 8)])
    poly2 = Polygon([(12, 12), (18, 12), (18, 18), (12, 18)])
    img = np.zeros((50, 50, 3), dtype=np.uint8)
    _, names = extract_scale_and_names(img, [poly1, poly2])
    assert names[0] == "Room 1"  # "8" rejected as dimension
    assert names[1] == "1/2 Bath"  # trailing quotes stripped


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_sanitizes_ocr_artifacts(mock_run: MagicMock) -> None:
    """Dimension '8' and trailing quotes become Room N / cleaned name."""
    # Poly1 centroid (2.5,2.5) inside box (0,0)-(5,5) "8" -> rejected, Room 1
    # Poly2 centroid (7.5,7.5) inside box (5,5)-(10,10) "1/2 Bath"" -> "1/2 Bath"
    mock_run.return_value = [
        ([[0, 0], [5, 0], [5, 5], [0, 5]], "8"),
        ([[5, 5], [10, 5], [10, 10], [5, 10]], '1/2 Bath"'),
        ([[10, 10], [20, 10], [20, 20], [10, 20]], "Formal Living"),
    ]
    poly1 = Polygon([(0, 0), (5, 0), (5, 5), (0, 5)])
    poly2 = Polygon([(5, 5), (10, 5), (10, 10), (5, 10)])
    poly3 = Polygon([(10, 10), (20, 10), (20, 20), (10, 20)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    _, names = extract_scale_and_names(img, [poly1, poly2, poly3])
    assert names[0] == "Room 1"  # "8" rejected as dimension
    assert names[1] == "1/2 Bath"  # trailing quote stripped
    assert names[2] == "Formal Living"


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_uses_override_when_provided(
    mock_run: MagicMock,
) -> None:
    """When pixels_per_ft_override > 0, use it instead of OCR scale."""
    mock_run.return_value = []  # OCR not used for scale when override set
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    scale, names = extract_scale_and_names(img, [poly], pixels_per_ft_override=80.0)
    assert scale == 80.0
    assert names == ["Room 1"]


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_uses_override_when_provided(
    mock_run: MagicMock,
) -> None:
    """When pixels_per_ft_override > 0, use it instead of OCR scale."""
    mock_run.return_value = []  # No scale in OCR
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    scale, names = extract_scale_and_names(img, [poly], pixels_per_ft_override=80.0)
    assert scale == 80.0  # Override used, not DEFAULT_PIXELS_PER_FT
    assert names == ["Room 1"]


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_uses_override_when_provided(mock_run: MagicMock) -> None:
    """pixels_per_ft_override bypasses OCR scale extraction."""
    mock_run.return_value = []  # OCR not used for scale
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    scale, names = extract_scale_and_names(img, [poly], pixels_per_ft_override=80.0)
    assert scale == 80.0
    assert names == ["Room 1"]


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_uses_override_when_provided(
    mock_run: MagicMock,
) -> None:
    """When pixels_per_ft_override is provided, use it instead of OCR scale."""
    mock_run.return_value = []  # OCR irrelevant for scale when override present
    poly = Polygon([(0, 0), (10, 0), (10, 10), (0, 10)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    scale, names = extract_scale_and_names(img, [poly], pixels_per_ft_override=80.0)
    assert scale == 80.0
    assert names == ["Room 1"]


@patch("app.services.ocr_scale._run_ocr")
def test_extract_scale_and_names_sanitizes_ocr_artifacts(mock_run: MagicMock) -> None:
    """Dimension '8' → Room N; trailing quotes stripped from '1/2 Bath\"\"' → '1/2 Bath'."""
    # Boxes: (xmin,ymin)-(xmax,ymax); poly centroid (5,5) inside "1/2 Bath" box
    mock_run.return_value = [
        ([[0, 0], [50, 0], [50, 20], [0, 20]], '1/2 Bath"'),
        ([[60, 0], [80, 0], [80, 20], [60, 20]], "8"),
        ([[0, 30], [60, 30], [60, 50], [0, 50]], "Formal Living"),
    ]
    poly_inside_bath = Polygon([(2, 2), (20, 2), (20, 18), (2, 18)])  # centroid ~(11,10) in bath
    poly_inside_8 = Polygon([(65, 5), (75, 5), (75, 15), (65, 15)])  # centroid in "8" box
    poly_inside_living = Polygon([(10, 35), (50, 35), (50, 45), (10, 45)])
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    _, names = extract_scale_and_names(img, [poly_inside_bath, poly_inside_8, poly_inside_living])
    assert names[0] == "1/2 Bath"  # trailing quote stripped
    assert names[1] == "Room 2"  # "8" rejected as dimension
    assert names[2] == "Formal Living"
