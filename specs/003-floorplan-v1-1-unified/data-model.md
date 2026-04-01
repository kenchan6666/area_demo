# Data Model: v1.1（003）

**Spec**: `specs/003-floorplan-v1-1-unified/spec.md`  
**Related contract**: `specs/003-floorplan-v1-1-unified/contracts/analyze-v1-1.md`

## 1. 概述

v1.1 在现有 **Room / AnalysisResult** 概念上扩展：**矢量区域**、**墙段测量**、**关门元数据**（主路径为 `polygon` 后处理）、**导出包**。所有真实面积/长度均依赖 **用户输入总建筑面积** 与 **均匀缩放**（见 `measurement-calibration-policy.md`）。

---

## 2. 实体

### 2.1 `VectorSegment`（几何，无单位）

| 字段 | 类型 | 规则 |
|------|------|------|
| `type` | `"line" \| "arc"` | 必填 |
| `start`, `end` | `[number, number]` 像素或归一化坐标 | 与现有 `polygon` 坐标系一致 |
| `arc_params` | object? | 仅 `arc`：`center`, `radius`, `start_angle`, `end_angle`, `clockwise` |

### 2.2 `VectorRegion`

| 字段 | 类型 | 规则 |
|------|------|------|
| `fill_color_rgba` | `[r,g,b,a]` | 与 v1.0 彩色透明块一致 |
| `segments` | `VectorSegment[]` | 闭合环：首尾隐含或显式闭合 |

### 2.3 `WallSegment`（测量 + 拓扑）

| 字段 | 类型 | 规则 |
|------|------|------|
| `segment_id` | string | **全局唯一**（单次分析内）；共享墙两侧房间 **相同 id** |
| `segment_index` | int | 在该房间环上的顺序（便于 UI） |
| `segment_type` | `"line" \| "arc"` | 与几何段一致 |
| `length_real` | number | 真实长度；v1.1 主流程 **须** 已提交总面积，成功响应中 **应为** 标定后数值 |
| `unit` | string | 如 `ft`, `m` |
| `neighbor_room_ids` | string[] | 邻接房间 id；外墙 `[]` |
| `neighbor_room_names` | string[] | 展示用，可与 id 并存 |

**校验**

- 对任意两房 A、B，若共享物理墙，则存在 **同一** `segment_id` 出现在 A、B 的 `wall_segments` 中，且 **长度相等**（容差 ε）。
- 禁止同一房间内两条 `wall_segments` 具有相同 `segment_id`。

### 2.4 `RoomMeasurements`

| 字段 | 类型 | 规则 |
|------|------|------|
| `area_real` | number? | 分房面积；v1.1 分析成功路径下 **须有** 标定值（与 003 必填总面积一致） |
| `wall_segments` | `WallSegment[]` | FR-005 |

### 2.5 `DoorClosureMeta`

| 字段 | 类型 | 规则 |
|------|------|------|
| `enabled` | bool | 与请求 `close_doors` 一致；**v1.1 默认可为 `true`** |
| `strategy` | string | v1.1 主路径建议 `polygon_postfix_v1`；legacy 可为 `selective_gap_bridging_v1` |
| `candidate_count` | int | 门候选总数 |
| `bridged_count` | int | 已修复门洞数（直线补齐/裁切后的有效修复） |
| `rejected_corridor_count` | int | 排除的长走廊候选数 |
| `rejected_uncertain_count` | int | 不确定未桥接数 |

### 2.6 `PostfixPolygonInfo`

| 字段 | 类型 | 规则 |
|------|------|------|
| `applied` | bool | `close_doors=true` 时主路径应为 `true` |
| `source` | string | `postfix_polygon` 或 `legacy_closed_wall_mask`（兼容/回归） |
| `ocr_remap_applied` | bool | post-fix 后是否重算 OCR 文本归属 |

### 2.7 `AnalysisResultV11`（响应根扩展）

在现有 JSON 上 **增量**：

| 字段 | 类型 | 规则 |
|------|------|------|
| `analysis_version` | `"v1.1"` | 可选；便于客户端分支 |
| `rooms[].vector_region` | `VectorRegion?` | 可分期 nullable |
| `rooms[].measurements` | `RoomMeasurements?` |  |
| `door_closure_meta` | `DoorClosureMeta?` | 标准路径应返回且 `enabled:true`；兼容关闭时为 `enabled:false` 或等价 |
| `postfix_polygon_meta` | `PostfixPolygonInfo?` | 标准路径建议返回 `applied:true`；兼容/legacy 时标注对应 `source` |

### 2.8 `ExportRow`（CSV 行逻辑模型，若实现 CSV）

扁平化：`room_id`, `room_name`, `area_real`, `unit`, `segment_id`, `length_real`, `neighbor_names`, `low_confidence_flag`…

---

## 3. 状态转换（编辑）

| 状态 | 说明 |
|------|------|
| `viewing` | 仅选中，未编辑 |
| `editing_draft` | 主图或矢量控件改动未确认 |
| `confirmed` | 用户确认；测量与侧栏以确认几何为准 |

**规则**：主图、侧栏示意图、数值表、OCR 房间名 **绑定同一最终几何源**（post-fix 后）；状态切换时 **不得** 出现长期脱节（003 FR-007 / Edge Cases）。

---

## 4. 与数据库

当前 Demo **无**强制 ORM 持久化；若未来持久化，建议表：`analysis_run`、`room_snapshot`、`wall_segment`（含 `segment_id` 外键关系）。
