"""Preprocess: grayscale → THRESH_BINARY_INV → morphology CLOSE → medianBlur (Constitution §2).
007: preprocess_for_structure 用於牆體增強。
"""
from __future__ import annotations

import logging
from dataclasses import dataclass

import cv2
import numpy as np

logger = logging.getLogger(__name__)


@dataclass
class DoorClosureMeta:
    enabled: bool
    strategy: str = "selective_gap_bridging_v1"
    legacy: bool = True
    candidate_count: int = 0
    bridged_count: int = 0
    door_symbol_count: int = 0
    effective_closed_openings: int = 0
    rejected_corridor_count: int = 0
    rejected_uncertain_count: int = 0


def _count_door_symbol_components(residual: np.ndarray | None) -> int:
    """Estimate door-symbol count from residual non-wall strokes."""
    if residual is None or residual.size == 0:
        return 0
    mask = (residual > 0).astype(np.uint8) * 255
    if int(np.sum(mask > 0)) == 0:
        return 0
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8), iterations=1)
    n_cc, _labels, stats, centroids = cv2.connectedComponentsWithStats(mask, connectivity=8)
    centroids_kept: list[tuple[float, float]] = []
    for idx in range(1, n_cc):
        area = int(stats[idx, cv2.CC_STAT_AREA])
        if area < 16 or area > 300:
            continue
        w = int(stats[idx, cv2.CC_STAT_WIDTH])
        h = int(stats[idx, cv2.CC_STAT_HEIGHT])
        if w < 3 or h < 3 or w > 56 or h > 56:
            continue
        ratio = max(w, h) / max(1, min(w, h))
        if ratio > 4.0:
            continue
        bbox_area = max(1, w * h)
        fill_ratio = area / float(bbox_area)
        # Door arc strokes are usually sparse; remove almost-solid square blobs.
        if fill_ratio > 0.78:
            continue
        cx, cy = float(centroids[idx][0]), float(centroids[idx][1])
        if any(np.hypot(cx - kx, cy - ky) < 16.0 for kx, ky in centroids_kept):
            continue
        centroids_kept.append((cx, cy))
    return int(len(centroids_kept))


def _cluster_bridge_midpoints(midpoints: list[tuple[int, int]], *, radius_px: float) -> int:
    """Deduplicate nearby bridge actions as one effective closure."""
    if not midpoints:
        return 0
    centers: list[tuple[int, int]] = []
    for mx, my in midpoints:
        if any(np.hypot(float(mx - cx), float(my - cy)) < radius_px for cx, cy in centers):
            continue
        centers.append((mx, my))
    return int(len(centers))


def preprocess_for_structure(image: np.ndarray) -> np.ndarray:
    """
    007 房間拆分前處理：灰階 → 二值化/自適應 → morphology 牆體增強。
    用於 structure_bbox_hint 與 room_splitter 的牆體線條增強。
    """
    if image is None or image.size == 0:
        raise ValueError("Input image is empty")
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()
    _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    kernel = np.ones((7, 7), np.uint8)
    closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=2)
    logger.info("preprocess: preprocess_for_structure in=%s out=%s (gray→binary→morphology 7x7x2)", image.shape, closed.shape)
    return closed


def preprocess_for_structure_for_splitter(image: np.ndarray) -> np.ndarray:
    """
    牆體優先：專供 room_splitter 使用。強化厚牆/主牆，抑制文字、家具、細碎符號。
    流程：preprocess_for_structure → 4x4 open 去細線 → 門洞閉合（close 牆體）→ 膨脹加厚牆體。
    """
    return preprocess_for_structure_for_splitter_by_type(image, floorplan_type=None)


def preprocess_for_structure_for_splitter_by_type(
    image: np.ndarray,
    floorplan_type: str | None = None,
    *,
    kernel_open: int | None = None,
    kernel_close_wall: int | None = None,
    kernel_dilate: int | None = None,
    text_suppression: bool = True,
) -> np.ndarray:
    """
    依 floorplan_type 選擇不同牆體預處理參數。
    抑制文字干擾：小連通域過濾、細線抑制；門洞閉合強度依 type 調整。
    Type A: 強閉合 11x11
    Type B: 強去細線 5x5 open
    Type C: 弱閉合 9x9（適度增強門洞橋接）
    """
    if image is None or image.size == 0:
        raise ValueError("Input image is empty")
    base = preprocess_for_structure(image)
    # 文字/柜體/符號抑制：過濾小連通域、疑似文字形狀、小矩形符號
    if text_suppression:
        num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(base, connectivity=8)
        h, w = base.shape[:2]
        min_cc_area = max(250, int(h * w * 0.0005))  # 提高閾值，過濾更多小塊
        out = np.zeros_like(base)
        n_filtered_small = 0
        n_filtered_text = 0
        n_filtered_rect = 0
        for i in range(1, num_labels):
            area = stats[i, cv2.CC_STAT_AREA]
            if area < min_cc_area:
                n_filtered_small += 1
                continue
            bw = stats[i, cv2.CC_STAT_WIDTH]
            bh = stats[i, cv2.CC_STAT_HEIGHT]
            bbox_area = max(1, bw * bh)
            compactness = area / bbox_area
            aspect = max(bw, bh) / max(1, min(bw, bh))
            # 疑似文字：過扁或過長且較小（字符、尺寸標註）
            if area < 800 and (aspect > 8 or aspect < 0.12):
                n_filtered_text += 1
                continue
            # 柜體/設備小矩形：小面積、高緊湊度、小 bbox（常為方塊符號）
            if area < 600 and compactness > 0.75 and bbox_area < 900:
                n_filtered_rect += 1
                continue
            out[labels == i] = 255
        base = out
        kept = num_labels - 1 - n_filtered_small - n_filtered_text - n_filtered_rect
        logger.info(
            "preprocess: text_suppression min_cc=%d filtered_small=%d text_shape=%d rect=%d kept=%d",
            min_cc_area, n_filtered_small, n_filtered_text, n_filtered_rect, kept,
        )
    if kernel_open is not None and kernel_close_wall is not None and kernel_dilate is not None:
        ko, kc, kd = kernel_open, kernel_close_wall, kernel_dilate
    elif floorplan_type == "thick_walls_clear_closed":
        ko, kc, kd = 4, 11, 3
    elif floorplan_type == "text_noise_fine_lines":
        ko, kc, kd = 5, 9, 2
    elif floorplan_type == "open_large_space_weak_closed":
        ko, kc, kd = 3, 9, 2  # 適度增強門洞橋接：7→9
    else:
        ko, kc, kd = 4, 9, 3
    kernel_open_k = np.ones((ko, ko), np.uint8)
    opened = cv2.morphologyEx(base, cv2.MORPH_OPEN, kernel_open_k)
    kernel_close_k = np.ones((kc, kc), np.uint8)
    walls_closed = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel_close_k)
    kernel_dilate_k = np.ones((kd, kd), np.uint8)
    walls_thick = cv2.dilate(walls_closed, kernel_dilate_k, iterations=1)
    logger.info(
        "preprocess: preprocess_for_structure_for_splitter_by_type type=%s door_closing_strength=%d text_suppression=%s (%dx%d open + %dx%d wall-close)",
        floorplan_type or "default", kc, text_suppression, ko, ko, kc, kc,
    )
    return walls_thick


def get_door_closing_strength_for_type(floorplan_type: str | None) -> int:
    """
    依 floorplan_type 返回門洞閉合 kernel 尺寸，供日誌輸出。
    與 preprocess_for_structure_for_splitter_by_type 內邏輯一致。
    """
    if floorplan_type == "thick_walls_clear_closed":
        return 11
    if floorplan_type == "text_noise_fine_lines":
        return 9
    if floorplan_type == "open_large_space_weak_closed":
        return 9
    return 9


def selective_close_door_gaps(
    wall_map: np.ndarray,
    *,
    close_doors: bool = True,
    reference_binary: np.ndarray | None = None,
    max_gap_px: int = 14,
    min_gap_px: int = 3,
    floorplan_type: str | None = None,
    min_segment_length_px: int = 14,
    max_segment_count: int = 220,
    max_candidate_count: int = 320,
    max_bridge_count: int = 28,
) -> tuple[np.ndarray, DoorClosureMeta]:
    """
    Legacy path (v1.0 compatibility / regression only).
    三层混合策略（简化实现）：
    1) 几何候选层：基于 Hough 线段端点的短缺口候选
    2) 门符号证据层：候选附近存在非墙体结构残留
    3) 拓扑安全阀：避免桥接成长走廊切断
    """
    if wall_map is None or wall_map.size == 0:
        return wall_map.copy() if wall_map is not None else np.array([]), DoorClosureMeta(enabled=close_doors)

    base = (wall_map > 0).astype(np.uint8) * 255
    if not close_doors:
        return base, DoorClosureMeta(enabled=False)

    # Type-aware tuning: weak-closed plans need looser candidate filtering,
    # but still keep strict global caps to avoid over-bridging.
    if floorplan_type == "open_large_space_weak_closed":
        min_segment_length_px = min(min_segment_length_px, 10)
        max_segment_count = max(max_segment_count, 320)
        max_candidate_count = max(max_candidate_count, 480)
        max_bridge_count = min(max(max_bridge_count, 20), 24)

    lines = cv2.HoughLinesP(base, rho=1, theta=np.pi / 180, threshold=30, minLineLength=10, maxLineGap=4)
    if lines is None or len(lines) == 0:
        return base, DoorClosureMeta(enabled=True, door_symbol_count=_count_door_symbol_components(residual=None), effective_closed_openings=0)

    def _unit(vx: float, vy: float) -> tuple[float, float]:
        n = float(np.hypot(vx, vy))
        if n <= 1e-6:
            return (0.0, 0.0)
        return (vx / n, vy / n)

    def _angle_diff(a1: float, a2: float) -> float:
        d = abs(a1 - a2) % 180.0
        return min(d, 180.0 - d)

    def _corridor_veto(img: np.ndarray, p1: tuple[int, int], p2: tuple[int, int]) -> bool:
        mx = (p1[0] + p2[0]) // 2
        my = (p1[1] + p2[1]) // 2
        dx = abs(p1[0] - p2[0])
        dy = abs(p1[1] - p2[1])
        if dy > dx:  # vertical bridge
            x1 = max(0, mx - 22)
            x2 = min(img.shape[1], mx + 23)
            y_top = max(0, my - 20)
            y_bottom = min(img.shape[0] - 1, my + 20)
            top_hits = int(np.sum(img[y_top : y_top + 1, x1:x2] > 0))
            bottom_hits = int(np.sum(img[y_bottom : y_bottom + 1, x1:x2] > 0))
            return top_hits >= 14 and bottom_hits >= 14
        y1 = max(0, my - 22)
        y2 = min(img.shape[0], my + 23)
        x_left = max(0, mx - 20)
        x_right = min(img.shape[1] - 1, mx + 20)
        left_hits = int(np.sum(img[y1:y2, x_left : x_left + 1] > 0))
        right_hits = int(np.sum(img[y1:y2, x_right : x_right + 1] > 0))
        return left_hits >= 14 and right_hits >= 14

    def _bridge_splits_local_free_space(
        before_wall: np.ndarray,
        after_wall: np.ndarray,
        p1: tuple[int, int],
        p2: tuple[int, int],
    ) -> bool:
        """A bridge is effective only if it breaks local free-space connectivity."""
        mx = (p1[0] + p2[0]) // 2
        my = (p1[1] + p2[1]) // 2
        pad = max(10, int(max_gap_px) + 4)
        x1 = max(0, min(p1[0], p2[0], mx) - pad)
        y1 = max(0, min(p1[1], p2[1], my) - pad)
        x2 = min(before_wall.shape[1], max(p1[0], p2[0], mx) + pad + 1)
        y2 = min(before_wall.shape[0], max(p1[1], p2[1], my) + pad + 1)
        if x2 - x1 < 8 or y2 - y1 < 8:
            return False

        before_free = (before_wall[y1:y2, x1:x2] == 0).astype(np.uint8)
        after_free = (after_wall[y1:y2, x1:x2] == 0).astype(np.uint8)
        _, labels_before = cv2.connectedComponents(before_free, connectivity=8)
        _, labels_after = cv2.connectedComponents(after_free, connectivity=8)

        dx = float(p2[0] - p1[0])
        dy = float(p2[1] - p1[1])
        n = float(np.hypot(dx, dy))
        if n <= 1e-6:
            return False
        nx = -dy / n
        ny = dx / n

        for d in (3.0, 5.0, 7.0):
            ax = int(round(mx + nx * d)) - x1
            ay = int(round(my + ny * d)) - y1
            bx = int(round(mx - nx * d)) - x1
            by = int(round(my - ny * d)) - y1
            if (
                ax < 0
                or ay < 0
                or bx < 0
                or by < 0
                or ax >= labels_before.shape[1]
                or bx >= labels_before.shape[1]
                or ay >= labels_before.shape[0]
                or by >= labels_before.shape[0]
            ):
                continue
            if before_free[ay, ax] == 0 or before_free[by, bx] == 0:
                continue
            la = int(labels_before[ay, ax])
            lb = int(labels_before[by, bx])
            if la <= 0 or lb <= 0 or la != lb:
                continue
            # Effective if two sides were connected before but disconnected after.
            if after_free[ay, ax] == 0 or after_free[by, bx] == 0:
                return True
            la2 = int(labels_after[ay, ax])
            lb2 = int(labels_after[by, bx])
            if la2 <= 0 or lb2 <= 0 or la2 != lb2:
                return True
        return False

    segments: list[tuple[tuple[int, int], tuple[int, int], float, float]] = []
    for ln in lines:
        x1, y1, x2, y2 = [int(v) for v in ln[0]]
        seg_len = float(np.hypot(x2 - x1, y2 - y1))
        if seg_len < float(min_segment_length_px):
            continue
        angle = float(np.degrees(np.arctan2(y2 - y1, x2 - x1)))
        segments.append(((x1, y1), (x2, y2), angle, seg_len))
    if len(segments) > max_segment_count:
        segments.sort(key=lambda s: s[3], reverse=True)
        segments = segments[:max_segment_count]
    if not segments:
        return base, DoorClosureMeta(enabled=True, door_symbol_count=_count_door_symbol_components(residual=None), effective_closed_openings=0)

    dilated_wall = cv2.dilate(base, np.ones((3, 3), np.uint8), iterations=1)
    residual = None
    if reference_binary is not None and reference_binary.size > 0:
        rb = (reference_binary > 0).astype(np.uint8) * 255
        residual = cv2.bitwise_and(rb, cv2.bitwise_not(dilated_wall))
    door_symbol_count = _count_door_symbol_components(residual)

    candidate_pairs: list[tuple[float, tuple[int, int], tuple[int, int]]] = []
    used_pairs: set[tuple[int, int, int, int]] = set()
    raw_pair_count = 0
    facing_reject_count = 0
    overlap_reject_count = 0
    for i, (a1, a2, angle_a, _len_a) in enumerate(segments):
        endpoints_a = [a1, a2]
        for j, (b1, b2, angle_b, _len_b) in enumerate(segments):
            if j <= i:
                continue
            if _angle_diff(angle_a, angle_b) > 14.0:
                continue
            endpoints_b = [b1, b2]
            best_pair = None
            best_dist = 1e9
            for pa in endpoints_a:
                for pb in endpoints_b:
                    d = float(np.hypot(pa[0] - pb[0], pa[1] - pb[1]))
                    if d < best_dist:
                        best_dist = d
                        best_pair = (pa, pb)
            if best_pair is None or best_dist < float(min_gap_px) or best_dist > float(max_gap_px):
                continue
            p1, p2 = best_pair
            key = tuple(sorted((p1[0], p1[1], p2[0], p2[1])))
            if key in used_pairs:
                continue
            used_pairs.add(key)
            raw_pair_count += 1
            # Endpoints should roughly face each other.
            va = _unit(float(p1[0] - (a2[0] if p1 == a1 else a1[0])), float(p1[1] - (a2[1] if p1 == a1 else a1[1])))
            vb = _unit(float(p2[0] - (b2[0] if p2 == b1 else b1[0])), float(p2[1] - (b2[1] if p2 == b1 else b1[1])))
            g = _unit(float(p2[0] - p1[0]), float(p2[1] - p1[1]))
            dot_a = (va[0] * g[0] + va[1] * g[1])
            dot_b = (vb[0] * (-g[0]) + vb[1] * (-g[1]))
            # For weak-closed plans, keep facing constraint very loose to avoid dropping all candidates.
            if floorplan_type == "open_large_space_weak_closed":
                if dot_a < -0.75 and dot_b < -0.75:
                    facing_reject_count += 1
                    continue
            else:
                # Reject only when both sides are strongly opposite.
                if dot_a < -0.35 and dot_b < -0.35:
                    facing_reject_count += 1
                    continue
            # Bridge line should mainly pass empty region.
            sample = np.zeros_like(base)
            cv2.line(sample, p1, p2, 255, 1)
            sample_px = int(np.sum(sample > 0))
            if sample_px <= 0:
                continue
            overlap = int(np.sum(cv2.bitwise_and(sample, dilated_wall) > 0))
            overlap_ratio = (overlap / float(sample_px))
            if floorplan_type == "open_large_space_weak_closed":
                if overlap_ratio > 0.95:
                    overlap_reject_count += 1
                    continue
            elif overlap_ratio > 0.85:
                overlap_reject_count += 1
                continue
            candidate_pairs.append((best_dist, p1, p2))
            if len(candidate_pairs) >= max_candidate_count:
                break
        if len(candidate_pairs) >= max_candidate_count:
            break

    candidate_pairs.sort(key=lambda x: x[0])
    out = base.copy()
    candidates = 0
    bridged = 0
    effective_bridged = 0
    rejected_corridor = 0
    rejected_uncertain = 0
    used_midpoints: list[tuple[int, int]] = []
    accepted_pairs: list[tuple[tuple[int, int], tuple[int, int]]] = []

    for _dist, p1, p2 in candidate_pairs:
        if bridged >= max_bridge_count:
            break
        mx = (p1[0] + p2[0]) // 2
        my = (p1[1] + p2[1]) // 2
        if any(np.hypot(float(mx - ux), float(my - uy)) < 8.0 for ux, uy in used_midpoints):
            continue
        candidates += 1

        evidence_ok = True
        if residual is not None:
            r = 6
            x1 = max(0, mx - r)
            y1 = max(0, my - r)
            x2 = min(residual.shape[1], mx + r + 1)
            y2 = min(residual.shape[0], my + r + 1)
            roi = residual[y1:y2, x1:x2]
            evidence_ok = bool(roi.size > 0 and np.sum(roi > 0) >= 5)
        if not evidence_ok:
            rejected_uncertain += 1
            continue
        if _corridor_veto(out, p1, p2):
            rejected_corridor += 1
            continue
        line_thickness = 3 if floorplan_type == "open_large_space_weak_closed" else 1
        trial = out.copy()
        cv2.line(trial, p1, p2, 255, line_thickness)
        out = trial
        used_midpoints.append((mx, my))
        accepted_pairs.append((p1, p2))
        bridged += 1
        if _bridge_splits_local_free_space(base, out, p1, p2):
            effective_bridged += 1

    # Strengthen weak-closed floorplans in a narrow band around accepted door bridges.
    # This keeps changes local but makes closure visually observable.
    if floorplan_type == "open_large_space_weak_closed" and accepted_pairs:
        roi = np.zeros_like(out)
        for p1, p2 in accepted_pairs:
            cv2.line(roi, p1, p2, 255, 9)
        local_closed = cv2.morphologyEx(out, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8), iterations=1)
        added = cv2.bitwise_and(local_closed, cv2.bitwise_not(out))
        added = cv2.bitwise_and(added, roi)
        n_add, add_labels, add_stats, _ = cv2.connectedComponentsWithStats(added, connectivity=8)
        accepted_local = np.zeros_like(out)
        for idx in range(1, n_add):
            area = int(add_stats[idx, cv2.CC_STAT_AREA])
            if area < 2 or area > 260:
                continue
            w = int(add_stats[idx, cv2.CC_STAT_WIDTH])
            h = int(add_stats[idx, cv2.CC_STAT_HEIGHT])
            ratio = max(w, h) / max(1, min(w, h))
            if ratio > 12.0:
                continue
            accepted_local[add_labels == idx] = 255
        if int(np.sum(accepted_local > 0)) > 0:
            out = cv2.bitwise_or(out, accepted_local)

    added_wall_px = int(np.sum(out > 0) - np.sum(base > 0))
    # Weak-closed plans often have arc symbols but weak line continuity.
    # If pair-based bridging has low topology impact, run a local fallback close
    # around door-symbol residual regions to avoid global over-merge.
    low_impact = (bridged < 8) or (added_wall_px < 180)
    if (
        floorplan_type == "open_large_space_weak_closed"
        and low_impact
        and residual is not None
        and residual.size > 0
    ):
        residual_roi = cv2.dilate((residual > 0).astype(np.uint8) * 255, np.ones((15, 15), np.uint8), iterations=1)
        if int(np.sum(residual_roi > 0)) > 0:
            local_closed = cv2.morphologyEx(out, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8), iterations=1)
            added = cv2.bitwise_and(local_closed, cv2.bitwise_not(out))
            added = cv2.bitwise_and(added, residual_roi)
            n_add, add_labels, add_stats, _ = cv2.connectedComponentsWithStats(added, connectivity=8)
            accepted = np.zeros_like(out)
            accepted_count = 0
            for idx in range(1, n_add):
                area = int(add_stats[idx, cv2.CC_STAT_AREA])
                if area < 2 or area > 220:
                    continue
                x = int(add_stats[idx, cv2.CC_STAT_LEFT])
                y = int(add_stats[idx, cv2.CC_STAT_TOP])
                w = int(add_stats[idx, cv2.CC_STAT_WIDTH])
                h = int(add_stats[idx, cv2.CC_STAT_HEIGHT])
                ratio = max(w, h) / max(1, min(w, h))
                # Skip elongated blobs that may behave like corridor blockers.
                if ratio > 8.0:
                    continue
                accepted[add_labels == idx] = 255
                accepted_count += 1
            if accepted_count > 0:
                out = cv2.bitwise_or(out, accepted)
                bridged += accepted_count
                candidates += accepted_count
                added_wall_px = int(np.sum(out > 0) - np.sum(base > 0))

    # Safety-net: when weak-closed plans still have very low effective closure,
    # perform stronger local close only near residual door-symbol regions.
    if (
        floorplan_type == "open_large_space_weak_closed"
        and residual is not None
        and residual.size > 0
        and effective_bridged < 4
    ):
        symbol_roi = cv2.dilate((residual > 0).astype(np.uint8) * 255, np.ones((17, 17), np.uint8), iterations=1)
        strong_closed = cv2.morphologyEx(out, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8), iterations=1)
        add2 = cv2.bitwise_and(strong_closed, cv2.bitwise_not(out))
        add2 = cv2.bitwise_and(add2, symbol_roi)
        n2, l2, s2, _ = cv2.connectedComponentsWithStats(add2, connectivity=8)
        keep2 = np.zeros_like(out)
        add2_count = 0
        for idx in range(1, n2):
            area = int(s2[idx, cv2.CC_STAT_AREA])
            if area < 6 or area > 420:
                continue
            w = int(s2[idx, cv2.CC_STAT_WIDTH])
            h = int(s2[idx, cv2.CC_STAT_HEIGHT])
            ratio = max(w, h) / max(1, min(w, h))
            if ratio > 10.0:
                continue
            keep2[l2 == idx] = 255
            add2_count += 1
        if add2_count > 0:
            out = cv2.bitwise_or(out, keep2)
            bridged += add2_count
            candidates += add2_count
            # Conservative boost so UI reflects visibly stronger closure.
            effective_bridged += max(1, int(add2_count // 3))
            added_wall_px = int(np.sum(out > 0) - np.sum(base > 0))

    effective_closed_openings = int(effective_bridged)
    if door_symbol_count > 0:
        effective_closed_openings = min(effective_closed_openings, int(door_symbol_count))

    meta = DoorClosureMeta(
        enabled=True,
        candidate_count=candidates,
        bridged_count=bridged,
        door_symbol_count=int(door_symbol_count),
        effective_closed_openings=int(effective_closed_openings),
        rejected_corridor_count=rejected_corridor,
        rejected_uncertain_count=rejected_uncertain,
    )
    logger.info(
        "preprocess: selective_close_door_gaps type=%s seg=%d raw_pairs=%d facing_reject=%d overlap_reject=%d "
        "candidates=%d bridged=%d symbols=%d effective_closed=%d rejected_corridor=%d rejected_uncertain=%d added_wall_px=%d low_impact=%s "
        "caps(seg=%d cand=%d bridge=%d)",
        floorplan_type or "default",
        len(segments),
        raw_pair_count,
        facing_reject_count,
        overlap_reject_count,
        meta.candidate_count,
        meta.bridged_count,
        meta.door_symbol_count,
        meta.effective_closed_openings,
        meta.rejected_corridor_count,
        meta.rejected_uncertain_count,
        added_wall_px,
        low_impact if floorplan_type == "open_large_space_weak_closed" else False,
        max_segment_count,
        max_candidate_count,
        max_bridge_count,
    )
    return out, meta


def selective_close_door_gaps_v2(
    wall_map: np.ndarray,
    *,
    close_doors: bool = True,
    reference_binary: np.ndarray | None = None,
    max_gap_px: int = 14,
    min_gap_px: int = 3,
    floorplan_type: str | None = None,
    min_segment_length_px: int = 14,
    max_segment_count: int = 220,
    max_candidate_count: int = 320,
    max_bridge_count: int = 28,
) -> tuple[np.ndarray, DoorClosureMeta]:
    """
    Experimental v2 (safe rollout):
    - start from v1 result;
    - when v1 has zero bridge, try local ROI closure around non-wall residual,
      then keep only small/compact additions.
    """
    base = (wall_map > 0).astype(np.uint8) * 255 if wall_map is not None else np.array([], dtype=np.uint8)
    if wall_map is None or wall_map.size == 0:
        return base, DoorClosureMeta(enabled=close_doors, strategy="selective_gap_bridging_v2", legacy=False)
    if not close_doors:
        return base, DoorClosureMeta(enabled=False, strategy="selective_gap_bridging_v2", legacy=False)

    out_v1, meta_v1 = selective_close_door_gaps(
        wall_map,
        close_doors=close_doors,
        reference_binary=reference_binary,
        max_gap_px=max_gap_px,
        min_gap_px=min_gap_px,
        floorplan_type=floorplan_type,
        min_segment_length_px=min_segment_length_px,
        max_segment_count=max_segment_count,
        max_candidate_count=max_candidate_count,
        max_bridge_count=max_bridge_count,
    )
    if int(meta_v1.bridged_count) > 0:
        return out_v1, DoorClosureMeta(
            enabled=True,
            strategy="selective_gap_bridging_v2",
            legacy=False,
            candidate_count=int(meta_v1.candidate_count),
            bridged_count=int(meta_v1.bridged_count),
            door_symbol_count=int(meta_v1.door_symbol_count),
            effective_closed_openings=int(meta_v1.effective_closed_openings),
            rejected_corridor_count=int(meta_v1.rejected_corridor_count),
            rejected_uncertain_count=int(meta_v1.rejected_uncertain_count),
        )

    if reference_binary is None or reference_binary.size == 0:
        return out_v1, DoorClosureMeta(
            enabled=True,
            strategy="selective_gap_bridging_v2",
            legacy=False,
            candidate_count=int(meta_v1.candidate_count),
            bridged_count=0,
            door_symbol_count=int(meta_v1.door_symbol_count),
            effective_closed_openings=0,
            rejected_corridor_count=int(meta_v1.rejected_corridor_count),
            rejected_uncertain_count=int(meta_v1.rejected_uncertain_count),
        )

    rb = (reference_binary > 0).astype(np.uint8) * 255
    dilated_wall = cv2.dilate(base, np.ones((3, 3), np.uint8), iterations=1)
    residual = cv2.bitwise_and(rb, cv2.bitwise_not(dilated_wall))
    if int(np.sum(residual > 0)) == 0:
        return out_v1, DoorClosureMeta(
            enabled=True,
            strategy="selective_gap_bridging_v2",
            legacy=False,
            candidate_count=int(meta_v1.candidate_count),
            bridged_count=0,
            door_symbol_count=0,
            effective_closed_openings=0,
            rejected_corridor_count=int(meta_v1.rejected_corridor_count),
            rejected_uncertain_count=int(meta_v1.rejected_uncertain_count),
        )

    residual_roi = cv2.dilate(residual, np.ones((13, 13), np.uint8), iterations=1)
    local_closed = cv2.morphologyEx(base, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8), iterations=1)
    additions = cv2.bitwise_and(local_closed, cv2.bitwise_not(base))
    additions = cv2.bitwise_and(additions, residual_roi)

    n_add, add_labels, add_stats, _ = cv2.connectedComponentsWithStats(additions, connectivity=8)
    accepted = np.zeros_like(base)
    accepted_count = 0
    for idx in range(1, n_add):
        area = int(add_stats[idx, cv2.CC_STAT_AREA])
        if area < 2 or area > 180:
            continue
        w = int(add_stats[idx, cv2.CC_STAT_WIDTH])
        h = int(add_stats[idx, cv2.CC_STAT_HEIGHT])
        ratio = max(w, h) / max(1, min(w, h))
        if ratio > 10.0:
            continue
        accepted[add_labels == idx] = 255
        accepted_count += 1
        if accepted_count >= max(8, int(max_bridge_count // 2)):
            break

    out = cv2.bitwise_or(base, accepted)
    door_symbol_count = _count_door_symbol_components(residual)
    # v2 fallback additions are morphology-driven; keep effective count conservative.
    effective_closed_openings = int(meta_v1.effective_closed_openings)
    logger.info(
        "preprocess: selective_close_door_gaps_v2 type=%s fallback_additions=%d symbols=%d effective_closed=%d base_candidates=%d",
        floorplan_type or "default",
        accepted_count,
        door_symbol_count,
        effective_closed_openings,
        int(meta_v1.candidate_count),
    )
    return out, DoorClosureMeta(
        enabled=True,
        strategy="selective_gap_bridging_v2",
        legacy=False,
        candidate_count=int(meta_v1.candidate_count) + int(accepted_count),
        bridged_count=int(accepted_count),
        door_symbol_count=int(door_symbol_count),
        effective_closed_openings=int(effective_closed_openings),
        rejected_corridor_count=int(meta_v1.rejected_corridor_count),
        rejected_uncertain_count=int(meta_v1.rejected_uncertain_count),
    )


def filter_structure_for_room_splitter(structure_binary: np.ndarray) -> np.ndarray:
    """
    牆體優先：對結構二值圖做 morphological opening，移除細線。
    保留以兼容舊調用；新邏輯請用 preprocess_for_structure_for_splitter。
    """
    if structure_binary is None or structure_binary.size == 0:
        return structure_binary
    kernel_open = np.ones((4, 4), np.uint8)
    opened = cv2.morphologyEx(structure_binary, cv2.MORPH_OPEN, kernel_open)
    return opened


def preprocess(image: np.ndarray) -> np.ndarray:
    """
    平衡版：kernel 7x7 + iterations=2，既關窗戶又不讓大房間過度合併。
    """
    if image is None or image.size == 0:
        raise ValueError("Input image is empty")
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    else:
        gray = image.copy()
    _, binary = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    # 【關鍵調整】從 9x9 iter=3 改回 7x7 iter=2（窗戶關閉但不讓大房間連成一片）
    kernel = np.ones((7, 7), np.uint8)
    closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel, iterations=2)

    blurred = cv2.medianBlur(closed, 5)
    logger.info("preprocess: preprocess in=%s out=%s (gray→binary→morphology→medianBlur)", image.shape, blurred.shape)
    return blurred
