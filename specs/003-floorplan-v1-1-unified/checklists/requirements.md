# Specification Quality Checklist: 平面图分析 v1.1（统一流水线与产品能力）

**Purpose**: 在进入 `/speckit.plan` 或开发排期前，校验本规格完整性与可验收性。  
**Created**: 2026-03-26  
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] 聚焦用户价值与 v1.0/v1.1 边界，避免实现细节绑架验收
- [x] 三条核心用户故事可独立理解与测试
- [x] 十三条流水线以「能力 + FR-P」形式可映射到测试计划
- [x] 必备章节齐全（场景、边界、假设、需求、成功标准）

## Requirement Completeness

- [x] 无未解决的 `[NEEDS CLARIFICATION]`（可选模块用「发布清单」划定）
- [x] FR-001～FR-008 与 FR-P01～FR-P13 可追溯到用户故事或流水线表
- [x] 成功标准含可量化项（含关门回归、走廊误桥接、墙长误差等）
- [x] 默认路径非回归（v1.0 基线）已写明
- [x] 全链路降级与可选模块（OCR/ML）边界已写明；**Step-11 比例尺为未来能力、v1.1 不验收**

## Feature Readiness

- [x] 验收场景覆盖 P1～P3
- [x] v1.1 以用户输入总建筑面积为唯一主标定；Step-11 比例尺延后，无双源优先级问题
- [x] IoU/面积误差类指标已列为建议门槛，待样张与真值就绪后填具体阈值

## Notes

- 详细历史叙述与部分门洞表格式说明可参考历史存档文档；冲突时以 `003` 为准。  
- 2026-03-26：Clarifications 已定稿—比例尺为未来可能实现；v1.1 以总建筑面积为主（与宪法 §1 一致）。  
- 2026-03-26：侧栏轮廓示意图 + 主图同源；共享墙 **单段 + 邻接标识**；Step-13 导出 **至少 CSV 或 JSON 一种**。  
- 2026-04-01：已同步 **宪法 v3.0**、`pipeline-flow-and-issues.md`、`measurement-calibration-policy.md`、`003/spec.md` + **`contracts/analyze-v1-1.md`**、`docs/TECHNICAL_FLOW_AND_PARAMETERS.md`、`SERVICES_STRUCTURE.md`。
