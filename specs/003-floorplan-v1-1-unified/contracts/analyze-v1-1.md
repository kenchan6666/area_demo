# Contract: `POST /api/analyze` v1.1（003）

**Spec**: `specs/003-floorplan-v1-1-unified/spec.md`  
**Updated**: 2026-04-02（新增 `door_assignment_mode`；细化 `postfix_polygon_meta` 字段）

## 1. Request（核心增量）

- `file`: 平面图文件（必填）
- `total_area`: number（必填，> 0）
- `unit`: string（必填，示例：`sqft` / `sqm`）
- `close_doors`: boolean（可选，默认 `true`；`false` 仅兼容/对照）
- `door_assignment_mode`: string（可选，默认 `"seed"`；取值 `"seed"` / `"bridge"`）
  - `"seed"` — BFS 最近点 + 大房间惩罚，将门洞面积赋给最近小房间（默认，稳健）
  - `"bridge"` — side band 多边形占比法，识别门两侧后赋给面积较小侧（卧室优先），同时从大空间输家切除门框区域以保证彩色渲染正确

> v1.1 主流程要求：`total_area` + `unit` 与图像同一提交语义，不可缺省。

## 2. Response（核心增量）

- `analysis_version`: `"v1.1"`（建议返回）
- `door_closure_meta`:  
  - `enabled`: boolean
  - `strategy`: string（示例：`polygon_postfix_yolo_guided_v1`）
  - `candidate_count`: integer — YOLO 检测到的门框数
  - `bridged_count`: integer — 成功关闭的门数（legacy 兼容字段）
  - `rejected_corridor_count`: integer
  - `rejected_uncertain_count`: integer
- `postfix_polygon_meta`:（当 `close_doors=true` 时返回）
  - `applied`: boolean
  - `strategy`: string
  - `total_polygons`: integer — clip 后的多边形总数
  - `changed_polygons`: integer — 经形态修复后发生变化的多边形数
  - `door_candidates`: integer — 参与 post-fix 的门框数
  - `door_guided_patches`: integer — 成功应用的门洞补丁数（含 bridge line 与形态 close）
  - `door_bridge_line_count`: integer — 绘制的方向延申桥接线数
  - `door_bridge_segments`: array — 桥接线坐标列表 `[[x1,y1,x2,y2], ...]`
  - `door_area_assigned_count`: integer — 成功分配门洞面积的门数
  - `door_area_unresolved_count`: integer — 未能分配的门数
  - `door_bridge_hint_rule_count`: integer — 使用桥接 side band 法分配的门数（`bridge` 模式有效）
  - `door_seed_claim_rule_count`: integer — 使用 BFS 种子法分配的门数（`seed` 模式有效）
  - `rejected_by_one_side_touch`: integer — 因双侧接触检查不通过被拒绝的候选数
  - `door_exterior_skipped_count`: integer — 外墙门（一侧在主体外）被跳过的数量
  - `ocr_remap_applied`: boolean — post-fix 后是否重做 OCR 房间归属
- `rooms[]`:  
  - `vector_region`（可分期）
  - `measurements.area_real`
  - `measurements.wall_segments[]`（含 `segment_id`、`length_real`、`neighbor_room_*`）

## 3. Validation / Errors

- `400/422`: 缺失或非法 `total_area` / `unit`
- `200`: 合法请求并返回可消费的分析结果

## 4. Compatibility Notes

- 标准路径默认 `close_doors=true`，`door_assignment_mode="seed"`。
- `close_doors=false` 用于 v1.0 对照回归，不作为主流程推荐路径。
- `door_assignment_mode="bridge"` 桥接模式适合含明确卧室门的标准户型；`"seed"` 模式适合更复杂或非标准布局。
- 当 `bridge` 模式下大型开放空间（如 LIVING DINING）clip 失败时，系统自动三级兜底保留原始多边形，不丢弃该房间。
