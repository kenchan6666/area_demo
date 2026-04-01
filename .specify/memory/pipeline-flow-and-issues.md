# 平面图分析 Pipeline 流程与状态

**Created**: 2026-03-13  
**Updated**: 2026-04-01（并入 `memory_2` 并对齐 003 规格）  
**版本基线**：当前稳定系统记为 v1.0；在不破坏默认行为前提下新增能力记为 v1.1。

## 当前路由状态

- 唯一正式路由：Unified Pipeline
- 不再默认回退 legacy pipeline
- 无法有效处理时返回 `422`，不静默切回旧路线

## Unified Pipeline（执行顺序）

1. Validate（类型/大小/基础尺寸）
2. Decode + Resize
3. Structure Preprocess
4. Main Body Segmentation（SAM2）
5. Domain Constraint
6. A+B+C Room Flow（splitter → filter → tiering → validator）
7. Polygon
8. Naming + OCR
9. Area Resolution
10. Response + Logging

## v1.1 关键扩展（003）

- 关门主路径：`polygon` 后处理 post-fix（默认 `close_doors=true`）
- 兼容路径：`close_doors=false` 时回到 v1.0 对照语义
- 墙段：`segment_id` 全局唯一，共享墙带邻接房间信息
- UI 同源：主图编辑、侧栏示意图、数值列表使用同一几何源
- 导出：CSV/JSON 至少一种

## 主要风险与运维注意

1) 模型资产缺失导致空分割  
2) 多环境路径差异导致模型加载失败  
3) 大文件与模型打包策略不一致导致线上行为偏差

## 参考

- `specs/003-floorplan-v1-1-unified/spec.md`
- `specs/003-floorplan-v1-1-unified/contracts/analyze-v1-1.md`
- `.specify/memory/measurement-calibration-policy.md`
