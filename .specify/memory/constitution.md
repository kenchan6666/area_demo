# Floor Plan Area Analyzer Constitution

## Version 3.0 | Last Updated: 2026-04-01

本宪法为本项目最高约束，适用于 spec / plan / tasks / implementation 全流程。

---

## 1. 项目使命

我们正在开发一个全端「建筑平面图自动面积计算器」项目：

- v1.0：当前稳定可运行、用于回归对照的基线版本。
- v1.1：`specs/003-floorplan-v1-1-unified/spec.md` 定义的增强能力集合。
- v1.1 主线输出：在兼容 v1.0 契约基础上，支持关门后处理、可编辑矢量边界、墙段长度、侧栏同源示意图、结构化导出（CSV/JSON 至少一种）。
- 测量主标定：以用户提交总建筑面积为主（口径按产品约定）。

---

## 2. Unified Pipeline 铁律

后端必须遵循 Unified 主路线，禁止将 legacy fallback 作为默认路径：

1) Validate + Load  
2) Resize + Preprocess  
3) Main Body Segmentation（SAM2）  
4) Room Split（A+B+C）  
5) Polygon + OCR + Area + Response

关门规则（v1.1）：

- 默认 `close_doors=true` 时，主路径在 `polygon` 生成后执行 post-fix 门形修复。
- legacy `closed_wall_mask` 仅用于兼容/回归，不得作为默认主路径。
- `close_doors=false` 时应回到 v1.0 对照语义。

OCR 规则：

- OCR 不得影响 SAM2 分割。
- OCR 主要用于房间命名/标注匹配，不得作为 v1.1 比例尺主标定前提。

---

## 3. 技术与架构规则

- 后端：FastAPI + uvicorn（Python 3.12+）
- 前端：React + TypeScript
- 包管理：后端 Poetry；前端 npm/pnpm
- 目录约定：使用当前仓库结构 `Backend/`、`Frontend/`
- 禁止无批准的云端付费 API 依赖

---

## 4. 测量与领域规则

- v1.1 主标定为总建筑面积；比例尺 OCR/手动标定属于未来能力（Step-11），不纳入 v1.1 必交付。
- 共享墙段在数据层应保持全局唯一（同一几何段同一 `segment_id`）。
- 主图、侧栏示意图、数值列表必须使用同一几何源，避免长期不一致。

---

## 5. 开发与测试铁律

- 开发顺序：优先 backend，再 frontend。
- 每个后端阶段都需有可独立运行的 pytest 基线测试。
- 测试文件放在 `Backend/tests/`，命名 `test_*.py`。
- 关键路径（关门、面积、墙段、契约）必须有回归测试。
- 实现完成必须附验证证据（测试结果或等效证明）。

---

## 6. 文档同步铁律

- 每次功能变更后，必须同步更新 `.specify/memory/*.md` 与对应 `specs/` 文档。
- 若宪法修改，需同步检查 plan/spec/tasks 模板与引用文件。

---

## 7. 治理

- Amendment：通过 `/speckit.constitution` 执行修订并记录影响。
- Versioning：MAJOR/MINOR/PATCH 语义化管理。
- Compliance：所有计划在实现前必须通过 Constitution Check。

---

## 相关文档

- `specs/003-floorplan-v1-1-unified/spec.md`（v1.1 权威规格）
- `.specify/memory/measurement-calibration-policy.md`（测量标定政策）
- `.specify/memory/pipeline-flow-and-issues.md`（流水线流程与风险）
- `specs/003-floorplan-v1-1-unified/contracts/analyze-v1-1.md`（Analyze 契约）

**Version**: 3.0 | **Ratified**: 2026-03-13 | **Last Amended**: 2026-04-01
