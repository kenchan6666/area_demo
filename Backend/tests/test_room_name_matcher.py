from shapely.geometry import Polygon

from app.services.naming.matcher import match_room_names


def test_match_room_names_uses_polygon_distance_gate_for_irregular_shape() -> None:
    # L-shape polygon: centroid is far from the OCR label, but the label is close
    # to polygon boundary and should still be accepted by Tier-2 matching.
    poly = Polygon(
        [
            (0, 0),
            (180, 0),
            (180, 20),
            (20, 20),
            (20, 180),
            (0, 180),
        ]
    )

    # OCR center at (28, 90): outside polygon but ~8px to boundary x=20.
    # If gate uses centroid distance, this likely falls back to Room 1.
    ocr_boxes = [([[26, 88], [30, 88], [30, 92], [26, 92]], "主人")]
    names = match_room_names([poly], ocr_boxes, image_hw=(200, 200), ratio=0.08)

    assert names == ["主人"]
