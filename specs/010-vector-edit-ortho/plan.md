# Implementation Plan: 矢量边界交互编辑与正交化增强

**Branch**: `010-vector-edit-ortho` | **Date**: 2026-04-02 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/010-vector-edit-ortho/spec.md`

---

## Summary

在现有矢量叠加层（`VectorOverlay` SVG）上增加可拖拽控制点，用户松开后自动执行正交吸附与共线节点消除；确认后侧栏示意图同步更新（对应 003 T051 + T062）。同步升级后端 `simplify_polygon_to_vector`：对接近矩形的多边形用最小外包矩形（MRR）直接替换；对复杂形状先做 PCA 旋转再正交化，解决「倾斜矩形因面积误差超限被跳过」的问题。

---

## Technical Context

**Language/Version**: Python 3.12+ (backend), TypeScript + React 18 (frontend)  
**Primary Dependencies**: Shapely（MRR、PCA 旋转）, NumPy（SVD），SVG pointer events（前端拖拽，无第三方库）  
**Storage**: 前端 React state（会话内），无新后端持久化  
**Testing**: pytest（backend），Vitest/手动验收（frontend）  
**Target Platform**: Chrome/Edge/Safari 桌面浏览器（触屏不在本版本范围）  
**Performance Goals**: 拖动延迟 ≤ 16ms（60fps）；松开后吸附处理 ≤ 100ms  
**Constraints**: 不新增后端 API 端点；`VectorRegionSchema` 输出格式向后兼容  
**Scale/Scope**: 单页面功能扩展，影响文件：`AreaCalculationPage.tsx`（~180 行新增）、`pipeline/utils.py`（~80 行新增/替换）

---

## Constitution Check

| 原则 | 检查结果 |
|------|---------|
| §2 统一主路线（post-fix 后处理） | ✅ 后端改动仅修改 `simplify_polygon_to_vector`（已在 post-fix 之后调用），不影响主流程 |
| §3 技术规范（FastAPI + React + Poetry） | ✅ 不引入新框架，SVG pointer events 为原生 Web API |
| §4 准确性（Pydantic、输出格式兼容） | ✅ VectorRegionSchema 不变，输出精度提升 |
| §7 Modularity First | ✅ 新辅助函数独立定义（`_minimum_rotated_rectangle_ortho`、`_pca_rotate_snap_restore`），前端工具函数内联于组件文件 |
| §8 Pytest 基准测试 | ✅ 计划新增 `test_vector_region_output.py`（T047）和 `test_ortho_upgrade.py` |
| 无违规 | 无需 Complexity Tracking |

---

## Project Structure

### Documentation (this feature)

```text
specs/010-vector-edit-ortho/
├── plan.md              ← 本文件
├── spec.md              ← 功能规格
├── research.md          ← 技术决策（Phase 0 输出）
├── data-model.md        ← 状态与数据模型（Phase 1 输出）
├── quickstart.md        ← 验收步骤（Phase 1 输出）
├── contracts/
│   └── edit-state-contract.md  ← 前端编辑状态协议（Phase 1 输出）
└── tasks.md             ← Phase 2 输出（/speckit.tasks 生成）
```

### Source Code

```text
Backend/
├── app/services/pipeline/
│   └── utils.py              ← 新增 _minimum_rotated_rectangle_ortho、
│                                _pca_rotate_snap_restore；
│                                simplify_polygon_to_vector 插入 Step 1.5
└── tests/
    ├── test_vector_region_output.py   ← T047：矢量输出格式与顶点数验证
    └── test_ortho_upgrade.py          ← 新增：MRR 替换 + PCA 旋转验证

Frontend/src/features/area-calculation/
└── AreaCalculationPage.tsx
    ├── 新增 state: editDrafts (Map<roomIdx, EditDraft>)
    ├── 新增 state: dragState (DragState | null)
    ├── 新增函数: snapAndClean()
    ├── 新增函数: polygonArea() [Shoelace]
    ├── 新增函数: hasSelfintersection()
    ├── 新增函数: recomputeWallSegments()
    ├── VectorOverlay 组件: 新增 ControlPoints + 拖动事件处理
    └── 新增 UI: 确认/放弃按钮（叠加在图片上方）
```

**Structure Decision**: 前端改动集中在单文件 `AreaCalculationPage.tsx`（内联函数），后端改动集中在 `pipeline/utils.py`，符合现有架构，无需新建文件（除测试文件外）。

---

## Phase 0: Research（已完成）

见 [research.md](./research.md)，所有 NEEDS CLARIFICATION 均已解决：

| 问题 | 决策 |
|------|------|
| 拖动交互库 | SVG pointer events + setPointerCapture（原生，无依赖） |
| 吸附时机 | 松开后处理（非实时） |
| 草稿存储 | React state（会话内，无后端） |
| 后端正交化 | MRR（面积比≥0.92）+ PCA fallback |
| 节点消除触发 | 共线 < 10° 删除 |
| 自相交检测 | 前端 O(n²) 线段求交 |

---

## Phase 1: Design（已完成）

见 [data-model.md](./data-model.md) 和 [contracts/edit-state-contract.md](./contracts/edit-state-contract.md)。

---

## Phase 2: Implementation Plan

### Story 1 + 2（P1）: 前端顶点拖动编辑

#### 2.1 `AreaCalculationPage.tsx` 状态扩展

- 新增 `editDrafts: Map<number, EditDraft>` state（roomIndex → 草稿）
- 新增 `dragState: DragState | null` state（当前拖动中的顶点信息）
- `EditDraft` 含 `coordinates`、`originalCoordinates`、`confirmed`、`isValid`

#### 2.2 工具函数（组件内部）

```typescript
// A. 正交吸附 + 共线合并（松开后调用）
snapAndClean(coords, snapAngleDeg=15, collinearDeg=10, maxAreaChangeFrac=0.20)

// B. Shoelace 多边形面积（用于面积误差保护）
polygonArea(coords)

// C. O(n²) 自相交检测（用于确认前校验）
hasSelfintersection(coords)

// D. 墙段重算（确认时调用，重建 wall_segments）
recomputeWallSegments(editedRoom, allRooms, pixelToUnitScale, lengthUnit)
```

#### 2.3 `VectorOverlay` 组件扩展

- 接收新 props：`editDrafts`、`onVertexDragEnd`、`onConfirm`、`onDiscard`
- 当 `selectedRoomIndex !== null` 且有 `vector_region` 时，在每个顶点渲染 `<circle>`（控制点）
- `<circle>` 绑定 `onPointerDown` → 初始化 `dragState`、`setPointerCapture`
- SVG 本体绑定 `onPointerMove`（仅 `dragState` 非空时更新坐标）、`onPointerUp`（触发 `snapAndClean`）
- 拖动预览使用 `editDrafts[roomIdx]?.coordinates`（覆盖 `room.vector_region.coordinates`）

#### 2.4 确认/放弃按钮

- 悬浮于图片右下角（`position: absolute`）
- 「确认」: `disabled={!editDraft?.isValid}` → 调用 `recomputeWallSegments` → 写回 result state → 清除草稿
- 「放弃」: 删除 `editDrafts[roomIdx]` → 恢复原始坐标
- 「形状无效」提示：`editDraft?.isValid === false` 时显示红色说明文字

#### 2.5 侧栏 `RoomWallDetail` 同步（T062）

- `RoomWallDetail` 接收的 `room` 已是确认后写回 result 的最新状态
- 确认 → result state 更新 → React 重渲染 → `RoomWallDetail` 自动使用新坐标/墙段
- 无需额外改动（利用现有 React 数据流）

---

### Story 3（P2）: 后端正交化升级

#### 2.6 `pipeline/utils.py` 新增函数

**`_minimum_rotated_rectangle_ortho(poly)`**:
```python
def _minimum_rotated_rectangle_ortho(poly, min_ratio=0.92, max_area_err=0.15):
    mrr = poly.minimum_rotated_rectangle
    ratio = poly.area / mrr.area if mrr.area > 0 else 0
    if ratio < min_ratio:
        return None
    # 将 MRR 旋转到轴对齐（取最近 H/V 边作为 x 轴）
    # 若轴对齐后面积误差 > max_area_err → 返回 None（触发 fallback）
    ...
    return axis_aligned_rect
```

**`_pca_rotate_snap_restore(poly, angle_snap_deg, max_area_change)`**:
```python
def _pca_rotate_snap_restore(poly, angle_snap_deg=25.0, max_area_change=0.22):
    coords = np.array(poly.exterior.coords[:-1])
    centered = coords - coords.mean(axis=0)
    _, _, Vt = np.linalg.svd(centered, full_matrices=False)
    angle = np.arctan2(Vt[0, 1], Vt[0, 0])  # 主方向角
    # 旋转 -angle → 执行现有 _orthogonalize_rectilinear → 旋转 +angle 恢复
    ...
```

#### 2.7 `simplify_polygon_to_vector` 集成新步骤

在 Step 1（D-P）之后、Step 2（正交化）之前插入 Step 1.5：

```python
# Step 1.5: 最小外包矩形检测
mrr_result = _minimum_rotated_rectangle_ortho(simplified)
if mrr_result is not None:
    return {
        "type": "polygon",
        "coordinates": list(mrr_result.exterior.coords[:-1]),
        "simplification_tolerance": tolerance,
    }
# 否则继续 Step 2（改用 _pca_rotate_snap_restore 替代 _orthogonalize_rectilinear）
```

Step 2 改为调用 `_pca_rotate_snap_restore`（内部仍调用 `_orthogonalize_rectilinear`，但先 PCA 旋转）。

---

### 测试计划

#### 后端测试

**`test_vector_region_output.py`**（T047）:
- 验证 `simplify_polygon_to_vector` 输出格式（`type`、`coordinates`、`simplification_tolerance`）
- 顶点数 < 原始多边形顶点数
- 与原始 polygon 面积误差 < 5%

**`test_ortho_upgrade.py`**（新增）:
- 旋转 5° 矩形 → 输出 4 顶点，各边角度 0°/90°，面积误差 ≤ 5%
- L 形（面积比 0.75）→ 不触发 MRR，输出 6-8 顶点
- 近矩形（面积比 0.95）→ 触发 MRR，输出 5 顶点（含闭合点）

#### 前端验收

按 [quickstart.md](./quickstart.md) 中的 7 个场景逐一验收。

---

## 执行顺序建议

```
[Step A] 后端：utils.py 新增 _minimum_rotated_rectangle_ortho + _pca_rotate_snap_restore
              → 集成到 simplify_polygon_to_vector Step 1.5
              → 写 test_ortho_upgrade.py + test_vector_region_output.py（T047）
              → poetry run pytest

[Step B] 前端：工具函数（snapAndClean、polygonArea、hasSelfintersection、recomputeWallSegments）
              → 独立测试这4个函数（console / unit test）

[Step C] 前端：VectorOverlay 控制点渲染 + 拖动事件
              → 先仅实现可见控制点，不含吸附

[Step D] 前端：松开后 snapAndClean 集成 + 动画过渡

[Step E] 前端：确认/放弃按钮 + result state 回写 + 侧栏同步（T062）

[Step F] 验收：按 quickstart.md 全场景验收 + npm run build
```

步骤 A 与步骤 B 可并行执行。
