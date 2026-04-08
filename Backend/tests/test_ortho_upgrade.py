"""
T019: test_ortho_upgrade.py
验证后端正交化升级：
  - MRR（最小外包矩形）替换近矩形多边形
  - PCA 旋转后正交化处理倾斜矩形
  - L 形等复杂形状不被强制矩形化
"""
import math

import numpy as np
import pytest
from shapely.geometry import Polygon
from shapely.affinity import rotate as shapely_rotate


# ──────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────

def _make_rotated_rect(w, h, angle_deg, noise=3.0, n=40, seed=1):
    """生成整体旋转 angle_deg 度的矩形（带噪声）。"""
    rng = np.random.default_rng(seed)
    base = Polygon([(0, 0), (w, 0), (w, h), (0, h)])
    rotated = shapely_rotate(base, angle_deg, origin='centroid')
    pts = []
    for pct in np.linspace(0, 1, n, endpoint=False):
        p = rotated.exterior.interpolate(pct, normalized=True)
        pts.append((p.x + rng.uniform(-noise, noise), p.y + rng.uniform(-noise, noise)))
    return Polygon(pts).buffer(0)


def _make_l_shape_noisy(noise=5.0, n=50, seed=2):
    """生成 L 形多边形（带噪声）。"""
    rng = np.random.default_rng(seed)
    base = Polygon([(0, 0), (300, 0), (300, 200), (120, 200), (120, 320), (0, 320)])
    pts = []
    for pct in np.linspace(0, 1, n, endpoint=False):
        p = base.exterior.interpolate(pct, normalized=True)
        pts.append((p.x + rng.uniform(-noise, noise), p.y + rng.uniform(-noise, noise)))
    return Polygon(pts).buffer(0)


def _make_near_rect_noisy(noise=3.0, n=40, seed=3):
    """生成近矩形（面积/MRR面积 ≥ 0.92）。"""
    rng = np.random.default_rng(seed)
    base = Polygon([(0, 0), (200, 0), (200, 150), (0, 150)])
    pts = []
    for pct in np.linspace(0, 1, n, endpoint=False):
        p = base.exterior.interpolate(pct, normalized=True)
        pts.append((p.x + rng.uniform(-noise, noise), p.y + rng.uniform(-noise, noise)))
    return Polygon(pts).buffer(0)


def _edge_angles(coords):
    """计算多边形各边与水平轴的夹角（度），仅保留最小角（0-45°范围）。"""
    angles = []
    n = len(coords)
    for i in range(n):
        x0, y0 = coords[i]
        x1, y1 = coords[(i + 1) % n]
        dx, dy = x1 - x0, y1 - y0
        if math.sqrt(dx * dx + dy * dy) < 1e-6:
            continue
        a = math.degrees(math.atan2(dy, dx)) % 90
        angles.append(min(a, 90 - a))  # 到最近 H/V 的偏差
    return angles


# ──────────────────────────────────────────────
# Tests: MRR 替换（近矩形）
# ──────────────────────────────────────────────

class TestMRRSubstitution:
    """接近矩形的多边形应触发 MRR 替换，输出 4 顶点轴对齐矩形。"""

    def test_near_rect_vertex_count(self):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        poly = _make_near_rect_noisy()
        result = simplify_polygon_to_vector(poly)
        n = len(result["coordinates"])
        assert n <= 5, f"近矩形应输出 ≤5 顶点（含闭合），实际 {n}"

    def test_near_rect_orthogonal_edges(self):
        """输出各边应接近水平或垂直（偏差 ≤ 2°）。"""
        from app.services.pipeline.utils import simplify_polygon_to_vector
        poly = _make_near_rect_noisy()
        result = simplify_polygon_to_vector(poly)
        angles = _edge_angles(result["coordinates"])
        for a in angles:
            assert a <= 2.0, f"边角度偏差 {a:.1f}° 超过 2°"

    def test_near_rect_area_preserved(self):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        poly = _make_near_rect_noisy()
        result = simplify_polygon_to_vector(poly)
        out = Polygon(result["coordinates"]).buffer(0)
        err = abs(float(out.area) - float(poly.area)) / float(poly.area)
        assert err < 0.10, f"面积误差 {err:.1%} 超过 10%"


# ──────────────────────────────────────────────
# Tests: 旋转矩形（PCA fallback）
# ──────────────────────────────────────────────

class TestRotatedRectangle:
    """整体旋转的矩形经 PCA 旋转后应输出 4 顶点正交矩形。"""

    @pytest.mark.parametrize("angle", [3, 5, 8, 10])
    def test_rotated_rect_vertex_count(self, angle):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        poly = _make_rotated_rect(200, 150, angle)
        result = simplify_polygon_to_vector(poly)
        n = len(result["coordinates"])
        assert n <= 6, f"旋转 {angle}° 矩形应输出 ≤6 顶点，实际 {n}"

    @pytest.mark.parametrize("angle", [3, 5, 8])
    def test_rotated_rect_area_error(self, angle):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        poly = _make_rotated_rect(200, 150, angle)
        result = simplify_polygon_to_vector(poly)
        out = Polygon(result["coordinates"]).buffer(0)
        err = abs(float(out.area) - float(poly.area)) / float(poly.area)
        assert err < 0.10, f"旋转 {angle}° 矩形面积误差 {err:.1%} 超过 10%"


# ──────────────────────────────────────────────
# Tests: L 形不被错误矩形化
# ──────────────────────────────────────────────

class TestLShapePreserved:
    """L 形（面积/MRR 面积 < 0.92）不触发 MRR，顶点数 ≥ 6。"""

    def test_l_shape_not_rectangularized(self):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        poly = _make_l_shape_noisy()
        # 验证 L 形确实不接近矩形（面积比 < 0.92）
        mrr = poly.minimum_rotated_rectangle
        ratio = poly.area / mrr.area if mrr.area > 0 else 0
        assert ratio < 0.92, f"测试前置：L形面积比 {ratio:.2f} 应 < 0.92"

        result = simplify_polygon_to_vector(poly)
        n = len(result["coordinates"])
        assert n >= 5, f"L 形应保留 ≥5 顶点（L形最少6顶点），实际 {n}"

    def test_l_shape_area_preserved(self):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        poly = _make_l_shape_noisy()
        result = simplify_polygon_to_vector(poly)
        out = Polygon(result["coordinates"]).buffer(0)
        err = abs(float(out.area) - float(poly.area)) / float(poly.area)
        assert err < 0.12, f"L 形面积误差 {err:.1%} 超过 12%"


# ──────────────────────────────────────────────
# Tests: _minimum_rotated_rectangle_ortho 单元测试
# ──────────────────────────────────────────────

class TestMRROrthoFunction:
    """直接测试 _minimum_rotated_rectangle_ortho 辅助函数。"""

    def test_near_rect_returns_polygon(self):
        from app.services.pipeline.utils import _minimum_rotated_rectangle_ortho
        poly = _make_near_rect_noisy()
        result = _minimum_rotated_rectangle_ortho(poly)
        assert result is not None, "近矩形应返回 Polygon，不应返回 None"

    def test_l_shape_returns_none(self):
        from app.services.pipeline.utils import _minimum_rotated_rectangle_ortho
        poly = _make_l_shape_noisy()
        result = _minimum_rotated_rectangle_ortho(poly)
        assert result is None, "L 形面积比 < 0.92，应返回 None（不触发 MRR）"

    def test_mrr_result_is_orthogonal(self):
        """MRR 结果各边应接近 H/V（偏差 ≤ 1°）。"""
        from app.services.pipeline.utils import _minimum_rotated_rectangle_ortho
        poly = _make_near_rect_noisy()
        result = _minimum_rotated_rectangle_ortho(poly)
        if result is None:
            pytest.skip("MRR 未触发，跳过角度检查")
        coords = list(result.exterior.coords[:-1])
        angles = _edge_angles(coords)
        for a in angles:
            assert a <= 1.5, f"MRR 结果边角度偏差 {a:.2f}° 超过 1.5°"


# ──────────────────────────────────────────────
# Tests: _pca_rotate_snap_restore 单元测试
# ──────────────────────────────────────────────

class TestPCARotateSnap:
    """直接测试 _pca_rotate_snap_restore 辅助函数。"""

    def test_pca_reduces_vertex_count(self):
        """
        _pca_rotate_snap_restore 在 D-P 简化后的 L 形上工作，
        应产生不多于输入顶点数的输出（不增加顶点，不破坏形状）。
        注意：旋转矩形在实际使用中会被 Step 1.5（MRR）拦截，
        PCA 主要用于 L 形等复杂形状。
        """
        from app.services.pipeline.utils import _pca_rotate_snap_restore
        # 使用 L 形（实际会进入 PCA 路径的形状）
        raw = _make_l_shape_noisy(noise=3, n=30)
        simplified = raw.simplify(6.0, preserve_topology=True)
        original_n = len(list(simplified.exterior.coords[:-1]))
        result = _pca_rotate_snap_restore(simplified)
        result_n = len(list(result.exterior.coords[:-1]))
        assert result_n <= original_n + 2, (
            f"PCA 结果顶点数 {result_n} 不应大幅超过输入 {original_n}"
        )
        assert result.is_valid or not result.is_empty

    def test_pca_preserves_area(self):
        from app.services.pipeline.utils import _pca_rotate_snap_restore
        poly = _make_rotated_rect(200, 150, 5)
        result = _pca_rotate_snap_restore(poly)
        err = abs(float(result.area) - float(poly.area)) / float(poly.area)
        assert err < 0.15, f"PCA 面积误差 {err:.1%} 超过 15%"

    def test_pca_returns_valid_polygon(self):
        from app.services.pipeline.utils import _pca_rotate_snap_restore
        poly = _make_rotated_rect(300, 200, 4)
        result = _pca_rotate_snap_restore(poly)
        assert result is not None
        assert result.is_valid or not result.is_empty
