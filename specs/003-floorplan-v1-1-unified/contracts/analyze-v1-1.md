# Contract: `POST /api/analyze` v1.1（003）

**Spec**: `specs/003-floorplan-v1-1-unified/spec.md`

## 1. Request（核心增量）

- `file`: 平面图文件（必填）
- `total_area`: number（必填，> 0）
- `unit`: string（必填，示例：`sqft` / `sqm`）
- `close_doors`: boolean（可选，默认 `true`；`false` 仅兼容/对照）

> v1.1 主流程要求：`total_area` + `unit` 与图像同一提交语义，不可缺省。

## 2. Response（核心增量）

- `analysis_version`: `"v1.1"`（建议返回）
- `door_closure_meta`:  
  - `enabled`
  - `strategy`（建议：`polygon_postfix_v1`）
  - `candidate_count`
  - `bridged_count`
  - `rejected_corridor_count`
  - `rejected_uncertain_count`
- `postfix_polygon_meta`:  
  - `applied`
  - `source`（`postfix_polygon` / `legacy_closed_wall_mask`）
  - `ocr_remap_applied`
- `rooms[]`:  
  - `vector_region`（可分期）
  - `measurements.area_real`
  - `measurements.wall_segments[]`（含 `segment_id`、`length_real`、`neighbor_room_*`）

## 3. Validation / Errors

- `400/422`: 缺失或非法 `total_area` / `unit`
- `200`: 合法请求并返回可消费的分析结果

## 4. Compatibility Notes

- 标准路径默认 `close_doors=true`。
- `close_doors=false` 用于 v1.0 对照回归，不作为主流程推荐路径。
