"""Parse Cubicasa5K model.svg to extract room polygons and room types for training."""
from __future__ import annotations

import xml.etree.ElementTree as ET
from pathlib import Path
from typing import TypedDict


class RoomPolygon(TypedDict):
    """Single room from SVG."""

    type: str  # e.g. Kitchen, Bath, Bedroom, LivingRoom
    name: str  # e.g. K, WC, MH
    polygon: list[tuple[float, float]]  # [(x,y), ...]
    has_label: bool  # True if NameLabel had explicit text (有房間名字才加入 class)


# Fallback: used when no dynamic discovery. Undefined / no-name -> 0
SPACE_TO_CLASS: dict[str, int] = {
    "Kitchen": 1,
    "Bath": 2,
    "Bedroom": 3,
    "LivingRoom": 4,
    "Outdoor": 5,
    "Utility": 6,
    "Laundry": 6,
    "Closet": 7,
    "WalkIn": 7,
    "Closet WalkIn": 7,
    "Terrace": 5,
    "Outdoor Terrace": 5,
    "Undefined": 0,
}


def _parse_points(points_str: str) -> list[tuple[float, float]]:
    """Parse SVG polygon points 'x1,y1 x2,y2 ...' into list of tuples."""
    if not points_str or not points_str.strip():
        return []
    coords: list[tuple[float, float]] = []
    for part in points_str.strip().split():
        pair = part.split(",")
        if len(pair) == 2:
            try:
                coords.append((float(pair[0]), float(pair[1])))
            except ValueError:
                pass
    return coords


def _get_space_type_from_class(cls: str) -> str:
    """Extract primary Space type from class like 'Space Bath' or 'Space Closet WalkIn'."""
    if not cls.startswith("Space "):
        return "Undefined"
    parts = cls.replace("Space ", "").strip().split()
    return parts[0] if parts else "Undefined"


def _get_name_from_element(g: ET.Element) -> str:
    """Extract room name from NameLabel text if visible."""
    for text_el in g.iter():
        if "NameLabel" in (text_el.get("class") or ""):
            for t in text_el.iter():
                if t.tag.endswith("}text") and t.text:
                    return (t.text or "").strip()
    return ""


def parse_rooms_from_svg(svg_path: str | Path) -> tuple[list[RoomPolygon], float, float]:
    """
    Parse model.svg and extract room polygons with types.

    Returns:
        (rooms, width, height) - rooms list and SVG viewBox dimensions
    """
    tree = ET.parse(svg_path)
    root = tree.getroot()

    # SVG viewBox / dimensions
    width = float(root.get("width", 1024))
    height = float(root.get("height", 1024))
    viewbox = root.get("viewBox")
    if viewbox:
        parts = viewbox.split()
        if len(parts) >= 4:
            width = float(parts[2])
            height = float(parts[3])

    rooms: list[RoomPolygon] = []
    for g in root.iter():
        cls = g.get("class") or ""
        if "Space" not in cls or "Wall" in cls or "Window" in cls or "Door" in cls:
            continue
        # Only direct Space elements (room polygons)
        if not cls.startswith("Space "):
            continue

        poly = None
        for el in g.iter():
            if el.tag.endswith("polygon"):
                pts = _parse_points(el.get("points", ""))
                if len(pts) >= 4:  # Room boundary has many points; Dimension marks have ~3
                    poly = el
                    break
        if poly is None:
            continue

        points_str = poly.get("points", "")
        coords = _parse_points(points_str)
        if len(coords) < 3:
            continue

        space_type = _get_space_type_from_class(cls)
        name = _get_name_from_element(g)
        has_label = bool(name)
        if not name:
            name = space_type

        rooms.append(
            RoomPolygon(
                type=space_type,
                name=name,
                polygon=coords,
                has_label=has_label,
            )
        )
    return rooms, width, height


# 無名稱房間統一使用此 class id，用於訓練邊界分割能力
UNNAMED_CLASS_ID = 1


def discover_room_classes(
    svg_paths: list[Path | str],
) -> tuple[dict[str, int], list[str]]:
    """
    掃描 SVGs 建立 class map。
    - Class 0: background
    - Class 1: Unnamed（無名稱房間，用於訓練邊界，不區分類型）
    - Class 2, 3...: 有名稱的類型 (Kitchen, Bath, ...)
    有名字的房間才加入具體類型；無名字的統一為 Unnamed，同樣參與訓練。
    """
    seen: set[str] = set()
    for p in svg_paths:
        rooms, _, _ = parse_rooms_from_svg(p)
        for r in rooms:
            if not r.get("has_label", False):
                continue
            t = r["type"]
            if t == "Undefined":
                continue
            seen.add(t)
    ordered = sorted(seen)
    # 有名稱類型從 2 開始（1 留給 Unnamed）
    space_to_class: dict[str, int] = {t: i + 2 for i, t in enumerate(ordered)}
    class_names = ["background", "Unnamed"] + ordered
    return space_to_class, class_names


def rooms_to_mask(
    rooms: list[RoomPolygon],
    height: int,
    width: int,
    svg_w: float,
    svg_h: float,
    space_to_class: dict[str, int] | None = None,
) -> "np.ndarray":
    """
    渲染房間 polygon 為語義 mask。所有房間都參與訓練邊界。
    - 有名稱且非 Undefined：使用具體類型 class (2, 3, 4...)
    - 無名稱或 Undefined：class 1 (Unnamed)，同樣訓練邊界
    """
    import numpy as np
    import cv2

    _map = space_to_class if space_to_class is not None else SPACE_TO_CLASS
    mask = np.zeros((height, width), dtype=np.uint8)
    scale_x = width / svg_w if svg_w else 1.0
    scale_y = height / svg_h if svg_h else 1.0

    for r in rooms:
        if r.get("has_label", False) and r["type"] != "Undefined" and r["type"] in _map:
            cid = _map[r["type"]]
        else:
            cid = UNNAMED_CLASS_ID  # 無名稱也訓練邊界
        poly = r["polygon"]
        pts = np.array(
            [[int(x * scale_x), int(y * scale_y)] for x, y in poly],
            dtype=np.int32,
        )
        cv2.fillPoly(mask, [pts], cid)
    return mask
