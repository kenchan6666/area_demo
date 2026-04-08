# Contract: Vector Edit State (Frontend Internal)

**Branch**: `010-vector-edit-ortho`  
**Date**: 2026-04-02  
**Type**: Frontend-internal state contract（无新后端 API，编辑为纯前端操作）

---

## 说明

本功能无新增后端 API 端点。所有编辑操作均在前端会话内完成，通过修改 React state 中的 `result.rooms[i].vector_region.coordinates` 和 `measurements.wall_segments` 实现数据同步。

后端变化仅为 `simplify_polygon_to_vector` 的**内部算法升级**（MRR + PCA），输出格式与现有 `VectorRegionSchema` 完全兼容，无需版本变更。

---

## 前端编辑操作协议

### 触发编辑模式

**条件**: 用户选中某房间（`selectedRoomIndex !== null`）且该房间有 `vector_region.coordinates`

**进入编辑模式时**:
- 在选中房间的所有顶点处渲染控制点（`<circle>` SVG 元素）
- 同时显示「确认」「放弃」操作按钮

---

### 拖动控制点

**输入**:
```
event: PointerEvent (pointerdown → pointermove → pointerup)
vertexIndex: number  // 被拖拽的顶点索引
svgCoords: [x: number, y: number]  // SVG 坐标系内的鼠标位置
```

**拖动中**:
- 实时更新 `editDraft.coordinates[vertexIndex]` 为 svgCoords
- 延迟: ≤ 16ms（一帧内更新）

**松开后触发 snapAndClean**:

输入: 当前 `editDraft.coordinates`（`number[][]`）

输出:
```typescript
{
  coords: [number, number][]  // 吸附后坐标（可能与输入相同）
  changed: boolean            // 是否发生吸附变化
  isValid: boolean            // 多边形是否无自相交
  vertexCount: number         // 吸附后顶点数（可能 < 输入，因节点消除）
}
```

吸附规则:
1. 若边与水平/垂直夹角 ≤ 15° → 吸附为精确 H/V
2. 吸附后面积与吸附前面积误差 > 20% → 跳过本次吸附（返回原坐标）
3. 相邻三顶点共线容差 < 10° → 删除中间顶点
4. 自相交检测：返回 `isValid: false` 时禁用确认

---

### 确认操作

**前置条件**: `isValid === true`

**操作**:
1. 将 `editDraft.coordinates` 写入 `result.rooms[i].vector_region.coordinates`
2. 调用 `recomputeWallSegments(...)` 重新计算该房间墙段
3. 写入 `result.rooms[i].measurements.wall_segments`
4. 触发侧栏 `RoomWallDetail` 重渲染（React state 联动）
5. 清除该房间的 `editDraft`

---

### 放弃操作

**操作**:
1. 从 `editDrafts` Map 中删除 `roomIndex` 对应条目
2. `VectorOverlay` 回退渲染原始 `room.vector_region.coordinates`

---

## 墙段重算约定

**pixel_to_unit_scale 获取方式**（确认时计算）:
```
originalPixelArea = shoelace(room.vector_region.coordinates)
// 如果 room.measurements.area_sqft 存在，使用该值
unitScale = sqrt(room.measurements.area_sqft / originalPixelArea)
// 单位与 room.measurements.length_unit 一致
```

**共享墙检测**（确认时重算）:
- 对编辑后的房间，逐边与其他所有房间（使用最新 `vector_region.coordinates`）做端点匹配
- 匹配容差: 3 pixels
- 匹配成功: `is_shared = true`, `neighbor_room_id = j`, `neighbor_room_name = rooms[j].name`

---

## 后端 VectorRegionSchema（不变）

```python
class VectorRegionSchema(BaseModel):
    type: str = "polygon"
    coordinates: list[list[float]]  # [[x,y],...], 首尾不重复
    simplification_tolerance: float | None = None
```

**兼容性声明**: 010 后端升级不修改此 schema，仅优化坐标质量（更正交、更少顶点）。
