"""OpenCV-based proposal box generation for finetuned SAM2 - connectedComponents + optional watershed."""
from __future__ import annotations

from typing import List, Tuple

import cv2
import numpy as np

# Minimum region area (pixels²) to keep as proposal - filter tiny noise
MIN_REGION_AREA = 500
# Maximum region area ratio - above this, optionally split with watershed
MAX_REGION_AREA_RATIO = 0.15  # 15% of image
# 004 US5: 小圖時放寬參數
SMALL_IMAGE_MIN_REGION_AREA = 250
SMALL_IMAGE_MAX_REGION_AREA_RATIO = 0.25
# Margin added to each bbox (pixels) - prevent clipping room edges
BBOX_MARGIN = 8


def preprocess_for_proposals(
    binary_img: np.ndarray,
    *,
    is_small_image: bool = False,
    min_region_area: int | None = None,
    max_area_ratio: float | None = None,
    bbox_margin: int = BBOX_MARGIN,
    use_watershed: bool = True,
) -> List[Tuple[int, int, int, int]]:
    """
    Generate proposal bounding boxes from binary image for SAM2 box prompts.

    Uses connectedComponentsWithStats to get regions, filters small ones,
    optionally splits large regions with watershed, returns [x1,y1,x2,y2] per proposal.

    Args:
        binary_img: Binary image (0/255, HxW) from preprocess output
        min_region_area: Minimum area to keep
        max_area_ratio: Regions larger than this ratio of image get watershed split
        bbox_margin: Margin added to each bbox
        use_watershed: If True, split large regions with watershed
        is_small_image: 004 - if True, use MIN=250, MAX_RATIO=0.25 for small images

    Returns:
        List of [x1, y1, x2, y2] bounding boxes
    """
    if binary_img is None or binary_img.size == 0:
        return []
    if is_small_image:
        min_region_area = SMALL_IMAGE_MIN_REGION_AREA
        max_area_ratio = SMALL_IMAGE_MAX_REGION_AREA_RATIO
    elif min_region_area is None:
        min_region_area = MIN_REGION_AREA
    if max_area_ratio is None:
        max_area_ratio = MAX_REGION_AREA_RATIO
    if len(binary_img.shape) > 2:
        binary_img = cv2.cvtColor(binary_img, cv2.COLOR_BGR2GRAY)
    if binary_img.dtype != np.uint8:
        binary_img = (binary_img > 0).astype(np.uint8) * 255

    h, w = binary_img.shape
    image_area = h * w

    # connectedComponentsWithStats - background is label 0
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary_img, connectivity=8)

    proposals: List[Tuple[int, int, int, int]] = []
    for i in range(1, num_labels):
        area = stats[i, cv2.CC_STAT_AREA]
        if area < min_region_area:
            continue

        x = stats[i, cv2.CC_STAT_LEFT]
        y = stats[i, cv2.CC_STAT_TOP]
        bw = stats[i, cv2.CC_STAT_WIDTH]
        bh = stats[i, cv2.CC_STAT_HEIGHT]
        x2, y2 = x + bw, y + bh

        if use_watershed and (area / image_area) > max_area_ratio:
            # Split large region with watershed
            region_mask = (labels == i).astype(np.uint8) * 255
            sub_boxes = _watershed_split(region_mask, x, y, min_region_area)
            for sx1, sy1, sx2, sy2 in sub_boxes:
                box = _add_margin(sx1, sy1, sx2, sy2, w, h, bbox_margin)
                if (box[2] - box[0]) > 2 and (box[3] - box[1]) > 2:
                    proposals.append(box)
        else:
            box = _add_margin(x, y, x2, y2, w, h, bbox_margin)
            if (box[2] - box[0]) > 2 and (box[3] - box[1]) > 2:
                proposals.append(box)

    return proposals


def _add_margin(
    x1: int, y1: int, x2: int, y2: int,
    img_w: int, img_h: int, margin: int
) -> Tuple[int, int, int, int]:
    """Clamp bbox with margin to image bounds."""
    x1 = max(0, x1 - margin)
    y1 = max(0, y1 - margin)
    x2 = min(img_w, x2 + margin)
    y2 = min(img_h, y2 + margin)
    return (x1, y1, x2, y2)


def _watershed_split(
    region_mask: np.ndarray,
    offset_x: int, offset_y: int,
    min_area: int,
) -> List[Tuple[int, int, int, int]]:
    """Split a large region mask into sub-regions using watershed."""
    # Distance transform + markers for watershed
    dist = cv2.distanceTransform(region_mask, cv2.DIST_L2, 5)
    _, sure_fg = cv2.threshold(dist, 0.3 * dist.max(), 255, 0)
    sure_fg = np.uint8(sure_fg)
    unknown = cv2.subtract(region_mask, sure_fg)
    num_markers, markers = cv2.connectedComponents(sure_fg)
    markers = markers + 1
    markers[unknown == 255] = 0
    cv2.watershed(
        cv2.cvtColor(region_mask, cv2.COLOR_GRAY2BGR),
        markers
    )
    markers[markers == -1] = 0

    sub_boxes: List[Tuple[int, int, int, int]] = []
    for m in range(2, num_markers + 1):
        comp = (markers == m).astype(np.uint8) * 255
        if np.sum(comp) < min_area:
            continue
        xs, ys = np.where(comp > 0)
        if len(xs) == 0:
            continue
        x1, x2 = int(np.min(ys)), int(np.max(ys))
        y1, y2 = int(np.min(xs)), int(np.max(xs))
        sub_boxes.append((offset_x + x1, offset_y + y1, offset_x + x2, offset_y + y2))

    if not sub_boxes:
        # Fallback: use whole region
        ys, xs = np.where(region_mask > 0)
        if len(xs) > 0:
            sub_boxes.append((
                offset_x + int(np.min(xs)), offset_y + int(np.min(ys)),
                offset_x + int(np.max(xs)), offset_y + int(np.max(ys))
            ))
    return sub_boxes
