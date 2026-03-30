"""Production: label-centered room seeds。OCR 房間標籤作為 seed 輔助來源。
僅用於 clean_labeled_floorplan，不覆蓋幾何分割結果。
"""
from __future__ import annotations

import logging
import math
import re
from typing import List, Tuple

import cv2
import numpy as np

from app.services.naming.lexicon import (
    HINT_BATHROOM,
    HINT_BEDROOM,
    HINT_KITCHEN,
    HINT_LIVING_DINING,
    HINT_MASTER_BEDROOM,
    HINT_CORRIDOR,
    HINT_STORAGE,
    match_room_name_to_lexicon,
)
from app.services.room_seed import RoomSeed

logger = logging.getLogger(__name__)

# hint -> seed_type for label-centered
_HINT_TO_SEED_TYPE = {
    HINT_LIVING_DINING: "large_room_seed",
    HINT_MASTER_BEDROOM: "medium_room_seed",
    HINT_BEDROOM: "medium_room_seed",
    HINT_KITCHEN: "small_room_seed",
    HINT_BATHROOM: "small_room_seed",
    HINT_STORAGE: "small_room_seed",
    HINT_CORRIDOR: "medium_room_seed",
}
LABEL_SEED_RADIUS = 15
MIN_LABEL_SEED_AREA = 200

# 同 hint 多個 OCR（如兩個「睡房」）：中心距離超過此值視為應分房，強制保留 label seed
_MIN_PAIRWISE_SEP_FOR_DUPLICATE_HINT_PX = 12.0
# 幾何 seed 質心若與其中兩個以上該類標籤中心皆在此距離內，視為「橫跨重複標籤區」而抑制（避免先長滿整個連通域）
_GEOM_SUPPRESS_NEAR_LABEL_PX = 280.0
_RM_ONLY_RE = re.compile(r"^\s*R\.?\s*M\.?\s*$", re.IGNORECASE)
# 同 hint OCR 若非常接近，多半是同一房間拆字（BED + BED RM / LIVING + DINING）
_SAME_HINT_DEDUP_NEAR_PX = 95.0
_SAME_HINT_DEDUP_NEAR_PX_BEDROOM = 55.0


def _norm_ocr_text(text: str) -> str:
    s = re.sub(r"[\.\,\;\:]+", " ", (text or "").upper())
    s = re.sub(r"\s+", " ", s).strip()
    return s


def _label_seed_priority(hint: str, text: str) -> int:
    """Higher is better when deduplicating near-by same-hint labels."""
    t = _norm_ocr_text(text)
    if hint == HINT_MASTER_BEDROOM:
        if "MASTER BED RM" in t or "MASTER BEDROOM" in t:
            return 100
        if "MASTER" in t:
            return 80
    if hint == HINT_BEDROOM:
        if "BED RM" in t or "BEDROOM" in t:
            return 70
        if t == "BED":
            return 50
    if hint == HINT_LIVING_DINING:
        if "LIVING & DINING" in t or "LIVING DINING" in t or "LIVING AND DINING" in t:
            return 100
        if "LIVING" in t or "DINING" in t:
            return 60
    if hint == HINT_BATHROOM:
        if "BATH RM" in t or "BATHROOM" in t:
            return 80
        if "BATH" in t:
            return 60
    if hint == HINT_KITCHEN and ("KITCHEN" in t or t == "KIT"):
        return 70
    return 40 + min(20, len(t))


def _ocr_box_center(box: List) -> Tuple[float, float]:
    xs = [p[0] for p in box]
    ys = [p[1] for p in box]
    return ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)


def generate_label_centered_seeds(
    main_mask: np.ndarray,
    ocr_boxes: List[Tuple[List, str]],
    *,
    seed_radius: int = LABEL_SEED_RADIUS,
) -> List[Tuple[RoomSeed, str, str]]:
    """
    從 OCR 房間名（經 lexicon 過濾）生成 label-centered seeds。
    返回 [(RoomSeed, seed_source, lexicon_hint)]，seed_source = "label_centered"。
    僅保留中心在 main_mask 內的標籤。
    """
    if not ocr_boxes or main_mask is None or main_mask.size == 0:
        return []

    main_bin = (main_mask > 0).astype(np.uint8) * 255
    h, w = main_mask.shape[:2]
    candidates: list[tuple[str, str, int, int, int]] = []  # hint, seed_type, ix, iy, priority

    for box, text in ocr_boxes:
        if not text or not text.strip():
            continue
        # "RM" 常是 BED RM 被拆字，保留给命名匹配，不作为独立分割 seed。
        if _RM_ONLY_RE.match(text.strip()):
            logger.info("label_seed: skip RM-only OCR token for seed generation")
            continue
        lex = match_room_name_to_lexicon(text.strip())
        if lex is None:
            continue
        seed_type = _HINT_TO_SEED_TYPE.get(lex.hint, "medium_room_seed")
        cx, cy = _ocr_box_center(box)
        ix, iy = int(round(cx)), int(round(cy))
        if ix < 0 or ix >= w or iy < 0 or iy >= h:
            continue
        if main_bin[iy, ix] == 0:
            continue
        priority = _label_seed_priority(lex.hint, text.strip())
        candidates.append((lex.hint, seed_type, ix, iy, priority))
        logger.info(
            "label_seed: candidate '%s' hint=%s prio=%d at (%d,%d)",
            text[:20], lex.hint, priority, ix, iy,
        )

    if not candidates:
        return []

    # 同 hint 且中心太近：視為同房間拆字，只保留高優先候選，避免過度分裂
    by_hint: dict[str, list[tuple[str, int, int, int]]] = {}
    for hint, seed_type, ix, iy, priority in candidates:
        by_hint.setdefault(hint, []).append((seed_type, ix, iy, priority))

    dedup_points: list[tuple[str, str, int, int]] = []
    dropped = 0
    for hint, items in by_hint.items():
        items_sorted = sorted(items, key=lambda x: (x[3], x[0]), reverse=True)
        kept_xy: list[tuple[int, int]] = []
        dedup_near_px = _SAME_HINT_DEDUP_NEAR_PX
        if hint in {HINT_BEDROOM, HINT_MASTER_BEDROOM}:
            # Bedroom labels are often spatially close in compact plans; keep more seeds.
            dedup_near_px = _SAME_HINT_DEDUP_NEAR_PX_BEDROOM
        for seed_type, ix, iy, _priority in items_sorted:
            too_close = False
            for kx, ky in kept_xy:
                if math.hypot(float(ix - kx), float(iy - ky)) <= dedup_near_px:
                    too_close = True
                    break
            if too_close:
                dropped += 1
                continue
            kept_xy.append((ix, iy))
            dedup_points.append((hint, seed_type, ix, iy))

    if dropped:
        logger.info("label_seed: dedup dropped_near_same_hint=%d", dropped)

    seeds: List[Tuple[RoomSeed, str, str]] = []
    for hint, seed_type, ix, iy in dedup_points:
        # 小圓形 seed 以標籤為中心
        seed_mask = np.zeros((h, w), dtype=np.uint8)
        cv2.circle(seed_mask, (ix, iy), seed_radius, 255, -1)
        seed_mask = cv2.bitwise_and(seed_mask, main_bin)
        if np.sum(seed_mask > 0) < MIN_LABEL_SEED_AREA:
            seed_mask = np.zeros((h, w), dtype=np.uint8)
            y1 = max(0, iy - 5)
            y2 = min(h, iy + 6)
            x1 = max(0, ix - 5)
            x2 = min(w, ix + 6)
            seed_mask[y1:y2, x1:x2] = 255
            seed_mask = cv2.bitwise_and(seed_mask, main_bin)
        if np.sum(seed_mask > 0) < 50:
            continue
        region_area = int(np.sum(seed_mask > 0))
        main_area = max(1, int(np.sum(main_bin > 0)))
        seeds.append((
            RoomSeed(
                mask=seed_mask,
                seed_type=seed_type,
                region_area=region_area,
                area_ratio_main=region_area / main_area,
            ),
            "label_centered",
            hint,
        ))
        logger.info("label_seed: keep hint=%s -> %s at (%d,%d)", hint, seed_type, ix, iy)
    logger.info("label_seed: generate_label_centered_seeds done n=%d", len(seeds))
    return seeds


def _seed_centroid_xy(seed: RoomSeed) -> tuple[float, float]:
    ys, xs = np.where(seed.mask > 0)
    if len(xs) == 0:
        return 0.0, 0.0
    return float(xs.mean()), float(ys.mean())


def _pairwise_far_enough(centers: list[tuple[float, float]], min_sep: float) -> bool:
    """是否存在一對中心點距離 >= min_sep（代表圖上兩處同類標籤，應分房）。"""
    if len(centers) < 2:
        return False
    for i in range(len(centers)):
        for j in range(i + 1, len(centers)):
            dx = centers[i][0] - centers[j][0]
            dy = centers[i][1] - centers[j][1]
            if math.hypot(dx, dy) >= min_sep:
                return True
    return False


def _hints_with_spatial_duplicates(
    label_seeds: List[Tuple[RoomSeed, str, str]],
    *,
    min_pairwise_sep_px: float = _MIN_PAIRWISE_SEP_FOR_DUPLICATE_HINT_PX,
) -> set[str]:
    by_hint: dict[str, list[tuple[float, float]]] = {}
    for lseed, _src, hint in label_seeds:
        by_hint.setdefault(hint, []).append(_seed_centroid_xy(lseed))
    out: set[str] = set()
    for hint, centers in by_hint.items():
        if _pairwise_far_enough(centers, min_pairwise_sep_px):
            out.add(hint)
            logger.info(
                "label_seed: spatial duplicate OCR labels for hint=%r count=%d -> force separate seeds",
                hint,
                len(centers),
            )
    return out


def _geom_suppressed_by_duplicate_labels(
    gseed: RoomSeed,
    duplicate_hint_centers: dict[str, list[tuple[float, float]]],
    *,
    near_px: float = _GEOM_SUPPRESS_NEAR_LABEL_PX,
) -> bool:
    gx, gy = _seed_centroid_xy(gseed)
    for _hint, centers in duplicate_hint_centers.items():
        if len(centers) < 2:
            continue
        close = sum(1 for cx, cy in centers if math.hypot(gx - cx, gy - cy) <= near_px)
        if close >= 2:
            return True
    return False


def merge_geometric_and_label_seeds(
    geometric_seeds: List[RoomSeed],
    label_seeds: List[Tuple[RoomSeed, str, str]],
    *,
    overlap_threshold: int = 100,
    min_pairwise_sep_px: float = _MIN_PAIRWISE_SEP_FOR_DUPLICATE_HINT_PX,
    geom_suppress_near_label_px: float = _GEOM_SUPPRESS_NEAR_LABEL_PX,
    ensure_min_geometric: int = 0,
) -> List[RoomSeed]:
    """
    合併 geometric 與 label-centered seeds。

    - 預設：若 label 與某 geometric seed 重疊夠大，跳過 label（舊行為，避免重複種子）。
    - **同 lexicon hint 多個 OCR 且空間分離**（如兩個「睡房」「浴室」）：強制保留所有對應 label seed，
      並**抑制**落在這些標籤附近的 geometric seed（避免單一幾何核先長滿整個連通域、吃掉分房）。
    - 輸出順序：**強制 label → 其餘 label → 保留的 geometric**，讓分房種子先執行 grow。
    """
    if not label_seeds:
        return list(geometric_seeds)

    dup_hints = _hints_with_spatial_duplicates(label_seeds, min_pairwise_sep_px=min_pairwise_sep_px)
    dup_centers: dict[str, list[tuple[float, float]]] = {}
    for lseed, _src, hint in label_seeds:
        if hint in dup_hints:
            dup_centers.setdefault(hint, []).append(_seed_centroid_xy(lseed))

    filtered_geom: List[RoomSeed] = []
    suppressed = 0
    for gs in geometric_seeds:
        if dup_hints and _geom_suppressed_by_duplicate_labels(
            gs, dup_centers, near_px=geom_suppress_near_label_px
        ):
            suppressed += 1
            logger.info(
                "label_seed: suppressed geometric seed %s (duplicate OCR hints nearby)",
                gs.seed_type,
            )
            continue
        filtered_geom.append(gs)
    if suppressed:
        logger.info("label_seed: suppressed %d geometric seeds due to duplicate label hints", suppressed)

    forced_labels: List[RoomSeed] = []
    optional_labels: List[RoomSeed] = []
    for lseed, _src, hint in label_seeds:
        if hint in dup_hints:
            forced_labels.append(lseed)
            continue
        cx = int(np.mean(np.where(lseed.mask > 0)[1]))
        cy = int(np.mean(np.where(lseed.mask > 0)[0]))
        overlaps = False
        for gs in filtered_geom:
            if 0 <= cy < gs.mask.shape[0] and 0 <= cx < gs.mask.shape[1]:
                if gs.mask[cy, cx] > 0:
                    overlap = int(np.sum((lseed.mask > 0) & (gs.mask > 0)))
                    if overlap >= overlap_threshold:
                        overlaps = True
                        break
        if not overlaps:
            optional_labels.append(lseed)
            logger.info("label_seed: keep optional label seed %s (no geometric overlap)", lseed.seed_type)

    if ensure_min_geometric > 0 and len(filtered_geom) < ensure_min_geometric and geometric_seeds:
        # 兜底：避免 label seed 完全接管，至少保留若干较大几何 seed。
        geom_fallback = sorted(geometric_seeds, key=lambda s: int(getattr(s, "region_area", 0)), reverse=True)
        kept = list(filtered_geom)
        for gs in geom_fallback:
            if any(g is gs for g in kept):
                continue
            kept.append(gs)
            if len(kept) >= ensure_min_geometric:
                break
        if len(kept) > len(filtered_geom):
            logger.warning(
                "label_seed: geometric fallback enabled keep=%d requested_min=%d",
                len(kept),
                ensure_min_geometric,
            )
            filtered_geom = kept

    merged = forced_labels + optional_labels + filtered_geom
    logger.info(
        "label_seed: merge_geometric_and_label_seeds forced_label=%d optional_label=%d geometric=%d total=%d",
        len(forced_labels),
        len(optional_labels),
        len(filtered_geom),
        len(merged),
    )
    return merged
