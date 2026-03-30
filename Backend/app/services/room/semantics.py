"""009-production-semantic-layer: 規則型 semantic_size_role 分類。"""
from __future__ import annotations

import logging
from dataclasses import dataclass

import numpy as np

from app.core.config import (
    get_semantic_auxiliary_in_area_allocation,
    get_semantic_open_areas_in_area_allocation,
)

logger = logging.getLogger(__name__)

FRAGMENT_AREA_RATIO_MAX = 0.003
FRAGMENT_COMPACTNESS_SYMBOL = 0.92
FRAGMENT_MIN_AREA_PX = 3000
SMALL_ROOM_AREA_RATIO_MIN = 0.003
SMALL_ROOM_AREA_RATIO_MAX = 0.03
SMALL_ROOM_COMPACTNESS_MIN = 0.28
MEDIUM_ROOM_AREA_RATIO_MIN = 0.03
MEDIUM_ROOM_AREA_RATIO_MAX = 0.12
MEDIUM_ROOM_COMPACTNESS_MIN = 0.25
LARGE_ROOM_AREA_RATIO_MIN = 0.12
LARGE_ROOM_AREA_RATIO_MAX = 0.55
LARGE_ROOM_COMPACTNESS_MIN = 0.18
OPEN_AREA_AREA_RATIO_MIN = 0.08
OPEN_AREA_COMPACTNESS_MAX = 0.35


@dataclass
class SemanticResult:
    semantic_size_role: str
    semantic_role_confidence: float
    semantic_reason: str
    is_main_room_candidate: bool
    is_auxiliary_candidate: bool
    is_fragment_candidate: bool
    is_open_area_candidate: bool
    included_in_area_allocation: bool


def _tier_to_semantic_fallback(tier: str, area_ratio_main: float) -> tuple[str, str]:
    if tier == "strong_closed":
        role = "large_room_candidate" if area_ratio_main > 0.08 else "medium_room_candidate"
    elif tier == "large_space":
        role = "large_room_candidate"
    elif tier == "small_space":
        role = "small_room_candidate"
    else:
        role = "open_area_candidate"
    return role, "fallback: tier"


def classify_semantic_role(
    mask: np.ndarray,
    tier: str,
    area_ratio_main: float,
    compactness: float,
    edge_touches: int,
    fill_stats: object | None,
    main_area: int,
    image_size: tuple[int, int],
) -> SemanticResult:
    try:
        img_h, img_w = image_size
        area_px = int(np.sum(mask > 0)) if mask is not None and mask.size > 0 else 0

        growth_ratio = 0.0
        if fill_stats is not None and hasattr(fill_stats, "before_px") and hasattr(fill_stats, "growth_px"):
            before = getattr(fill_stats, "before_px", 0) or 1
            growth = getattr(fill_stats, "growth_px", 0)
            growth_ratio = growth / before if before > 0 else 0.0

        if area_ratio_main < FRAGMENT_AREA_RATIO_MAX:
            reason = f"area_ratio={area_ratio_main:.4f}<{FRAGMENT_AREA_RATIO_MAX}"
            logger.debug("room_semantics: fragment ar=%.4f -> %s", area_ratio_main, reason)
            return _make_result("fragment_candidate", 0.85, reason)

        if area_px < FRAGMENT_MIN_AREA_PX and compactness > FRAGMENT_COMPACTNESS_SYMBOL:
            reason = f"area_px={area_px} compactness={compactness:.2f} symbol_like"
            logger.debug("room_semantics: fragment %s", reason)
            return _make_result("fragment_candidate", 0.80, reason)

        if growth_ratio < 0.01 and area_ratio_main < 0.01:
            reason = f"growth_ratio={growth_ratio:.3f} area_small"
            logger.debug("room_semantics: fragment %s", reason)
            return _make_result("fragment_candidate", 0.75, reason)

        if area_ratio_main >= OPEN_AREA_AREA_RATIO_MIN and compactness < OPEN_AREA_COMPACTNESS_MAX:
            reason = f"area_ratio={area_ratio_main:.4f} compactness={compactness:.2f} open"
            logger.debug("room_semantics: open_area %s", reason)
            return _make_result("open_area_candidate", 0.80, reason)

        if edge_touches >= 2 and area_ratio_main > 0.06 and compactness < 0.4:
            reason = f"edge_touches={edge_touches} area={area_ratio_main:.4f} connected"
            logger.debug("room_semantics: open_area %s", reason)
            return _make_result("open_area_candidate", 0.75, reason)

        if (
            SMALL_ROOM_AREA_RATIO_MIN <= area_ratio_main <= SMALL_ROOM_AREA_RATIO_MAX
            and compactness >= SMALL_ROOM_COMPACTNESS_MIN
            and edge_touches <= 2
        ):
            reason = f"area_ratio={area_ratio_main:.4f} compact={compactness:.2f} small"
            logger.debug("room_semantics: small_room %s", reason)
            return _make_result("small_room_candidate", 0.85, reason)

        if (
            LARGE_ROOM_AREA_RATIO_MIN <= area_ratio_main <= LARGE_ROOM_AREA_RATIO_MAX
            and compactness >= LARGE_ROOM_COMPACTNESS_MIN
        ):
            reason = f"area_ratio={area_ratio_main:.4f} compact={compactness:.2f} large"
            logger.debug("room_semantics: large_room %s", reason)
            return _make_result("large_room_candidate", 0.85, reason)

        if (
            MEDIUM_ROOM_AREA_RATIO_MIN <= area_ratio_main <= MEDIUM_ROOM_AREA_RATIO_MAX
            and compactness >= MEDIUM_ROOM_COMPACTNESS_MIN
        ):
            reason = f"area_ratio={area_ratio_main:.4f} compact={compactness:.2f} medium"
            logger.debug("room_semantics: medium_room %s", reason)
            return _make_result("medium_room_candidate", 0.85, reason)

        if area_ratio_main < 0.05:
            return _make_result("small_room_candidate", 0.65, f"area={area_ratio_main:.4f} fallback_small")
        if area_ratio_main > 0.15:
            return _make_result("large_room_candidate", 0.65, f"area={area_ratio_main:.4f} fallback_large")
        return _make_result("medium_room_candidate", 0.65, f"area={area_ratio_main:.4f} fallback_medium")

    except Exception as e:
        logger.warning("room_semantics: classify_semantic_role exception tier=%s: %s", tier, e)
        role, reason = _tier_to_semantic_fallback(tier, area_ratio_main)
        return _make_result(role, 0.5, reason)


def _make_result(
    role: str,
    confidence: float,
    reason: str,
) -> SemanticResult:
    is_main = role in ("large_room_candidate", "medium_room_candidate")
    is_aux = role == "small_room_candidate"
    is_frag = role == "fragment_candidate"
    is_open = role == "open_area_candidate"

    incl = True
    if is_frag:
        incl = False
    elif is_aux:
        incl = get_semantic_auxiliary_in_area_allocation()
    elif is_open:
        incl = get_semantic_open_areas_in_area_allocation()

    return SemanticResult(
        semantic_size_role=role,
        semantic_role_confidence=confidence,
        semantic_reason=reason,
        is_main_room_candidate=is_main,
        is_auxiliary_candidate=is_aux,
        is_fragment_candidate=is_frag,
        is_open_area_candidate=is_open,
        included_in_area_allocation=incl,
    )


def _compute_metrics(mask: np.ndarray, main_area: int, img_h: int, img_w: int) -> tuple[float, float, int]:
    if mask is None or mask.size == 0 or main_area <= 0:
        return 0.0, 0.0, 4
    area = int(np.sum(mask > 0))
    ys, xs = np.where(mask > 0)
    if len(ys) < 2 or len(xs) < 2:
        return 0.0, 0.0, 4
    x_min, x_max = int(xs.min()), int(xs.max())
    y_min, y_max = int(ys.min()), int(ys.max())
    bw = x_max - x_min + 1
    bh = y_max - y_min + 1
    bbox_area = max(1, bw * bh)
    compactness = area / bbox_area
    area_ratio_main = area / main_area
    thresh = max(8, int(0.02 * min(img_h, img_w)))
    edge_touches = sum([
        x_min <= thresh,
        x_max >= img_w - thresh,
        y_min <= thresh,
        y_max >= img_h - thresh,
    ])
    return area_ratio_main, compactness, edge_touches


def run_semantic_analysis(
    tiered_candidates: list,
    fill_stats_by_idx: dict[int, object],
    main_area: int,
    image_size: tuple[int, int],
) -> list[SemanticResult]:
    results: list[SemanticResult] = []
    img_h, img_w = image_size

    for i, c in enumerate(tiered_candidates):
        fs = fill_stats_by_idx.get(i)
        mask = getattr(c, "mask", None)
        tier = getattr(c, "tier", "unresolved")
        ar, comp, touches = _compute_metrics(mask, main_area, img_h, img_w)

        sr = classify_semantic_role(
            mask=mask,
            tier=tier,
            area_ratio_main=ar,
            compactness=comp,
            edge_touches=touches,
            fill_stats=fs,
            main_area=main_area,
            image_size=image_size,
        )
        results.append(sr)
        logger.info(
            "room_semantics: [%d] tier=%s -> %s conf=%.2f reason=%s",
            i, tier, sr.semantic_size_role, sr.semantic_role_confidence, sr.semantic_reason[:40],
        )

    return results

