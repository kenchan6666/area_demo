# Data Model: 矢量边界交互编辑与正交化增强

**Branch**: `010-vector-edit-ortho`  
**Date**: 2026-04-02

---

## 前端新增状态模型

### EditDraftState（编辑草稿态）

存储于 `AreaCalculationPage` 的 `editDrafts` React state：

```typescript
// key = roomIndex（与 room.room_index 对应）
type EditDrafts = Map<number, EditDraft>

interface EditDraft {
  // 用户编辑后的顶点坐标（image pixel space，首尾不重复）
  coordinates: [number, number][]
  // 编辑前的原始坐标快照（用于「放弃」操作还原）
  originalCoordinates: [number, number][]
  // 是否已确认（confirmed = 写回 result 状态；false = 草稿中）
  confirmed: boolean
}
```

### DragState（拖动进行中状态）

存储于 `VectorOverlay` 组件局部 state（不提升到父级，避免不必要重渲染）：

```typescript
interface DragState {
  roomIndex: number        // 正在编辑的房间
  vertexIndex: number      // 正在拖动的顶点索引（对应 coordinates[i]）
  startPointer: [number, number]  // 拖动起点（SVG 坐标系）
  startCoords: [number, number][] // 拖动开始时的完整坐标快照
} | null
```

### ControlPoint（控制点）

SVG 中渲染的可交互圆形元素，对应 `vector_region.coordinates[i]`：

```typescript
interface ControlPoint {
  x: number          // SVG 坐标（image pixel space）
  y: number
  vertexIndex: number
  isActive: boolean  // 当前被拖拽中
}
```

---

## 前端状态转换

```
[选中房间] → VectorOverlay 渲染 ControlPoints
     ↓
[pointerdown on ControlPoint] → DragState 初始化，setPointerCapture
     ↓
[pointermove] → 更新 EditDraft.coordinates[vertexIndex]（实时预览）
     ↓
[pointerup] → 触发 snapAndClean(coords)：
               1. 正交吸附（≤15° 边 → H/V）
               2. 共线合并（相邻夹角 < 10° → 删除中间节点）
               3. 面积保护（误差 > 20% → 跳过吸附）
               4. 自相交检测（结果存入 isValid flag）
     ↓
[确认按钮] → 若 isValid：将 EditDraft 写回 result.rooms[i].vector_region
              + 重算 measurements.wall_segments → 更新 result 状态
             若 !isValid：禁用确认，显示「形状无效」
     ↓
[放弃按钮] → 从 editDrafts 删除该 roomIndex 的草稿，恢复原始坐标
```

---

## 后端模型变化

### 现有模型（无需修改接口）

`VectorRegionSchema`（`schemas.py`）和 `WallSegmentSchema` 不变，010 的后端工作是**内部实现升级**，输出格式保持兼容。

### `simplify_polygon_to_vector` 新增内部步骤

在现有步骤 1（D-P）和步骤 2（正交化）之间插入：

```
Step 1: D-P 简化（现有）
  ↓
Step 1.5: 最小外包矩形检测（新增）
  - 若 poly.area / MRR.area ≥ 0.92 且面积误差 ≤ 15% → 直接返回轴对齐矩形
  - 否则继续
  ↓
Step 2: 正交化（升级：先 PCA 旋转到轴对齐 → snap → 旋转回）
  ↓
Step 3: 第二轮 D-P（现有）
  ↓
Step 4: 共线合并（现有）
  ↓
Step 5: 凸包检测（现有，threshold=0.95）
```

### 新增辅助函数（`pipeline/utils.py`）

```python
def _minimum_rotated_rectangle_ortho(poly) -> Polygon | None:
    """
    若 poly 接近矩形（area/MRR.area ≥ 0.92），返回轴对齐的矩形版本。
    面积误差 > 15% 时返回 None（触发 fallback）。
    """

def _pca_rotate_snap_restore(poly, angle_snap_deg=25.0, max_area_change=0.22) -> Polygon:
    """
    PCA 主方向旋转 → 轴对齐 → 逐边 snap → 旋转回原方向。
    替代现有 _orthogonalize_rectilinear，用于非矩形多边形。
    """
```

---

## 前端新增辅助函数（`AreaCalculationPage.tsx` 内部）

```typescript
// 对坐标列表执行正交吸附 + 共线合并
function snapAndClean(
  coords: [number, number][],
  snapAngleDeg = 15,
  collinearDeg = 10,
  maxAreaChangeFrac = 0.20
): { coords: [number, number][], changed: boolean }

// 计算多边形面积（Shoelace formula）
function polygonArea(coords: [number, number][]): number

// 检测多边形自相交
function hasSelfintersection(coords: [number, number][]): boolean

// 从坐标列表重新计算墙段（长度 + 共享墙检测）
function recomputeWallSegments(
  editedRoom: AnalyzeRoom,
  allRooms: AnalyzeRoom[],
  pixelToUnitScale: number,
  lengthUnit: string
): WallSegment[]
```
