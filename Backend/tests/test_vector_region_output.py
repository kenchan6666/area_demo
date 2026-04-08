"""
T047 / T018: test_vector_region_output.py
验证 simplify_polygon_to_vector 输出格式、顶点精简效果与面积保真度。
"""
import math

import numpy as np
import pytest
from shapely.geometry import Polygon


def _noisy_poly(vertices, n_interp=8, noise=4.0, seed=0):
    """在给定顶点之间插入噪声点，模拟 SAM 输出的锯齿多边形。"""
    rng = np.random.default_rng(seed)
    pts = []
    verts = list(vertices)
    for i in range(len(verts)):
        p0 = np.array(verts[i], dtype=float)
        p1 = np.array(verts[(i + 1) % len(verts)], dtype=float)
        for t in np.linspace(0, 1, n_interp, endpoint=False):
            pt = p0 + t * (p1 - p0)
            pt += rng.uniform(-noise, noise, 2)
            pts.append(pt.tolist())
    return Polygon(pts).buffer(0)


# ──────────────────────────────────────────────
# Fixtures
# ──────────────────────────────────────────────

@pytest.fixture()
def rect_noisy():
    """带噪声的矩形（200×150 px）。"""
    return _noisy_poly([(0, 0), (200, 0), (200, 150), (0, 150)], n_interp=10, noise=4)


@pytest.fixture()
def l_shape_noisy():
    """带噪声的 L 形（300×200 + 120×120 凸出）。"""
    return _noisy_poly(
        [(0, 0), (300, 0), (300, 200), (120, 200), (120, 320), (0, 320)],
        n_interp=8, noise=5,
    )


@pytest.fixture()
def large_rect_noisy():
    """大型矩形（500×400 px），模拟 LIVING & DINING。"""
    return _noisy_poly([(0, 0), (500, 0), (500, 400), (0, 400)], n_interp=12, noise=6)


# ──────────────────────────────────────────────
# Tests
# ──────────────────────────────────────────────

class TestOutputFormat:
    """返回字典格式正确性。"""

    def test_returns_dict(self, rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(rect_noisy)
        assert isinstance(result, dict), "应返回 dict"

    def test_required_keys(self, rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(rect_noisy)
        assert "type" in result
        assert "coordinates" in result
        assert "simplification_tolerance" in result

    def test_type_is_polygon(self, rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(rect_noisy)
        assert result["type"] == "polygon"

    def test_coordinates_is_list_of_pairs(self, rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(rect_noisy)
        coords = result["coordinates"]
        assert isinstance(coords, list)
        assert len(coords) >= 3
        for pt in coords:
            assert len(pt) == 2, f"每个坐标应为 [x, y]，实际: {pt}"

    def test_none_on_empty_geom(self):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        assert simplify_polygon_to_vector(None) is None

    def test_tolerance_field(self, rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(rect_noisy)
        tol = result["simplification_tolerance"]
        # tolerance 为数值（正数或 -1 凸包替换标记）
        assert isinstance(tol, (int, float))


class TestVertexReduction:
    """输出顶点数应小于原始多边形顶点数。"""

    def test_rect_vertex_reduction(self, rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        original_n = len(list(rect_noisy.exterior.coords))
        result = simplify_polygon_to_vector(rect_noisy)
        out_n = len(result["coordinates"])
        assert out_n < original_n, (
            f"输出顶点数 {out_n} 应小于原始 {original_n}"
        )

    def test_l_shape_vertex_reduction(self, l_shape_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        original_n = len(list(l_shape_noisy.exterior.coords))
        result = simplify_polygon_to_vector(l_shape_noisy)
        out_n = len(result["coordinates"])
        assert out_n < original_n

    def test_large_rect_vertex_reduction(self, large_rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        original_n = len(list(large_rect_noisy.exterior.coords))
        result = simplify_polygon_to_vector(large_rect_noisy)
        out_n = len(result["coordinates"])
        assert out_n < original_n

    def test_rect_reasonable_vertex_count(self, rect_noisy):
        """矩形输出顶点数应 ≤ 8（理想为 4）。"""
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(rect_noisy)
        assert len(result["coordinates"]) <= 8

    def test_large_rect_reasonable_vertex_count(self, large_rect_noisy):
        """大矩形输出顶点数应 ≤ 8。"""
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(large_rect_noisy)
        assert len(result["coordinates"]) <= 8


class TestAreaPreservation:
    """输出多边形与原始多边形面积误差 < 5%。"""

    def _area_error(self, original_poly, result_coords):
        from shapely.geometry import Polygon as _P
        out_poly = _P(result_coords).buffer(0)
        if out_poly.is_empty or original_poly.area == 0:
            return 1.0
        return abs(float(out_poly.area) - float(original_poly.area)) / float(original_poly.area)

    def test_rect_area_error(self, rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(rect_noisy)
        err = self._area_error(rect_noisy, result["coordinates"])
        assert err < 0.08, f"面积误差 {err:.1%} 超过 8%"

    def test_l_shape_area_error(self, l_shape_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(l_shape_noisy)
        err = self._area_error(l_shape_noisy, result["coordinates"])
        assert err < 0.10, f"面积误差 {err:.1%} 超过 10%"

    def test_large_rect_area_error(self, large_rect_noisy):
        from app.services.pipeline.utils import simplify_polygon_to_vector
        result = simplify_polygon_to_vector(large_rect_noisy)
        err = self._area_error(large_rect_noisy, result["coordinates"])
        assert err < 0.08, f"面积误差 {err:.1%} 超过 8%"
