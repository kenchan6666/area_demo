# 测量标定政策（与 v1.1 对齐）

**Status**: 生效中（2026-04-01）  
**权威规格**: `specs/003-floorplan-v1-1-unified/spec.md`  
**宪法**: `.specify/memory/constitution.md` §1 / §4

## 当前产品主线（v1.1）

- 主标定：用户输入总建筑面积（口径由产品约定）
- 面积分配：按房间像素/多边形面积占比分配总面积
- 墙长换算：在均匀平面缩放假设下与面积标定自洽
- 缺失总面积：不得冒充真实单位结果，应拒绝或提示补充

## 非 v1.1 主线能力

- 图面比例尺 OCR、手动 pixels_per_ft 标定等，属于未来能力（Step-11）
- 相关 legacy 字段可保留兼容，但产品叙述与验收不得将其作为主路径前置条件

## OCR 与分割约束

- OCR 不影响 SAM2 分割
- OCR 主要用于命名/标注匹配，不作为 v1.1 主标定来源

## 墙段与 UI 一致性

- 共享墙段应使用全局唯一 `segment_id`
- 主图、侧栏示意图、数值列表必须使用同一几何源

## 参考

- `specs/003-floorplan-v1-1-unified/spec.md`
- `specs/003-floorplan-v1-1-unified/contracts/analyze-v1-1.md`
- `.specify/memory/pipeline-flow-and-issues.md`
