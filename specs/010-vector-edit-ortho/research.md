# Research: 矢量边界交互编辑与正交化增强

**Branch**: `010-vector-edit-ortho`  
**Date**: 2026-04-02

---

## Decision 1: 前端拖动交互方案

**Decision**: 使用 SVG 原生 `pointerdown/pointermove/pointerup` 事件 + `setPointerCapture`，在现有 `VectorOverlay` SVG 内直接渲染可拖拽的控制点 `<circle>` 元素。

**Rationale**:
- 现有矢量层已是 SVG，复用坐标系（image pixel space）零摩擦
- `setPointerCapture` 确保 mousemove 事件不会在拖出元素时丢失（无需全局监听器）
- 无需引入第三方 drag 库（d3-drag / konva），保持轻量
- SVG pointer events 在现代浏览器（Chrome/Safari/Firefox）全面支持

**Alternatives considered**:
- Canvas (Konva/Fabric): 需要重写整个渲染层，工程量大，与现有 SVG 叠加层不兼容
- React DnD / dnd-kit: 设计用于列表/卡片排序，不适合坐标系内的精确像素拖拽
- 全局 window mousemove: 会在快速移动时 miss events，不如 pointer capture 可靠

---

## Decision 2: 正交吸附时机——松开后处理（非实时）

**Decision**: 拖动过程中只做实时橡皮筋预览（更新坐标），松开（`pointerup`）后触发一次正交化处理（共线合并 + 边吸附），不在 `pointermove` 内做。

**Rationale**:
- `pointermove` 在 60fps 下每帧调用，正交化有小量计算（约 0.1ms），实时执行会让 handle 位置「跳跃」（用户拖到倾斜位置会被立即矫正，违反直觉）
- 松开后处理符合「拖到满意位置 → 自动对齐」的用户心智模型（类似 Figma 的 snap 行为）
- 动画过渡（200ms ease-out）可让吸附动作可见，提升感知品质

**Alternatives considered**:
- 实时吸附：会导致 handle 在接近水平时「弹跳」，用户难以精确放置非正交角度（虽本需求最终要正交，但过程中需要自由控制）

---

## Decision 3: 草稿态存储——React state（非后端持久化）

**Decision**: 编辑草稿存储在 `AreaCalculationPage` 的 React state 中（`editDrafts: Map<roomIndex, number[][]>`），不调用后端 API。确认后更新前端的 `result` 状态（覆盖 `vector_region.coordinates` 和 `measurements`），侧栏数据同步更新。

**Rationale**:
- spec 明确"草稿仅在页面会话内有效"，无需后端持久化
- 前端直接计算更新后的墙段长度（使用已有的 `pixel_to_unit_scale` 和坐标），无需再次调用分析 API
- 简单、无网络依赖，响应即时

**How to recompute wall segments in frontend after edit**:
- 新坐标 → 提取边段（consecutive vertex pairs）
- 使用 `measurements.area_sqft / (原始 pixel 多边形面积)` 反算 `pixel_to_unit_scale`
- 每段长度 = 欧式距离 × scale
- 共享墙检测：与其他房间的 `vector_region.coordinates` 做端点匹配（tolerance = 3px）

---

## Decision 4: 后端正交化升级——最小外包矩形 + PCA fallback

**Decision**: 在 `simplify_polygon_to_vector` 的正交化步骤之前，先检测「是否接近矩形」：
1. 计算 `poly.area / poly.minimum_rotated_rectangle.area`
2. 若比值 ≥ 0.92 且 MRR 面积误差 ≤ 15%：直接用 `minimum_rotated_rectangle` 并旋转为轴对齐（axis-aligned）
3. 否则：PCA 计算主方向 → 旋转到轴对齐 → 现有逐边 snap → 旋转回来

**Rationale**:
- Shapely `minimum_rotated_rectangle` 内置，无额外依赖，精确到浮点精度
- 对于「整体旋转 5° 的矩形」场景，MRR 直接给出完美矩形，面积误差趋近于 0（仅矩形本身面积 vs 原多边形面积）
- PCA 旋转后再做 per-edge snap，消除「面积误差 > 22% 导致 snap 被整体跳过」的问题

**Shapely API**:
```python
from shapely.geometry import Polygon
mrr = poly.minimum_rotated_rectangle  # Returns a Polygon (rotated rectangle)
# Get the axis-aligned bounding box of MRR as a clean output:
# Option: rotate MRR to axis-aligned using its principal axis angle
```

**PCA 旋转**:
```python
import numpy as np
coords = np.array(poly.exterior.coords[:-1])
centered = coords - coords.mean(axis=0)
_, _, Vt = np.linalg.svd(centered)
angle = np.arctan2(Vt[0, 1], Vt[0, 0])  # principal axis angle
# rotate by -angle → snap → rotate back by +angle
```

**Alternatives considered**:
- 直接使用 `poly.convex_hull.minimum_rotated_rectangle`: 凸包 MRR 对 L 形有误差，不如直接用原多边形 MRR
- 增大 `max_area_change` 阈值到 0.35: 会让其他非矩形形状也被强制正交，破坏 L 形

---

## Decision 5: 节点消除触发条件

**Decision**: 松开拖动后，对正交化后的多边形执行「共线合并」：  
若三连续顶点 A-B-C 中，向量 AB 与 BC 夹角 < 10°（即共线容差），则删除 B，直接连 A→C。

**Rationale**:
- 与后端 `_merge_collinear_vertices` 逻辑对称，行为一致
- 10° 阈值：正交化后理论上角度为 0°，但浮点误差可能引入 0.001°；10° 足够宽松而不会误删真实转角（真实转角最小为 90°）
- 前端用 JS 实现 ≈ 10 行，无需依赖

---

## Decision 6: 自相交检测

**Decision**: 在「确认」按钮点击时，用 Shapely 等效逻辑的前端实现检测自相交：  
遍历所有边对，若非相邻边存在交点，则禁用确认并提示。

**Rationale**:
- 自相交判断不需要复杂库，O(n²) 线段求交对 6-12 顶点的多边形（最多 66 对）可忽略不计
- 自相交发生在「把某个 handle 拖到对面」时，这是异常操作，必须拦截

---

## Summary Table

| 决策 | 方案 | 关键理由 |
|------|------|---------|
| 拖动交互 | SVG pointer events + setPointerCapture | 复用坐标系，轻量，无第三方依赖 |
| 吸附时机 | 松开后处理 | 避免拖动时跳跃，符合 Figma 心智 |
| 草稿存储 | React state | spec 要求会话内有效，无需后端 |
| 后端正交化 | MRR + PCA fallback | 精确处理旋转矩形，Shapely 内置 |
| 节点消除 | 共线 < 10° 删除中间节点 | 与后端逻辑对称 |
| 自相交检测 | 前端 O(n²) 线段求交 | 6-12 顶点规模可忽略性能消耗 |
