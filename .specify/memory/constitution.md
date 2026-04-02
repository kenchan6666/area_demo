<!--
Sync Impact Report
Version change: 3.0 -> 4.0.0
Modified principles:
- 项目使命 -> 产品流与范围声明
- Unified Pipeline 铁律 -> 产品流专则
- 技术与架构规则 -> 架构边界与契约先行
- 开发与测试铁律 -> 交付顺序、验证与证据
- 文档同步铁律 -> 文档与模板同步
Added sections:
- Delivery Workflow
- Renovation Portal / Frontend Workflow Rules
Removed sections:
- None
Templates requiring updates:
- ✅ /Users/joeyip/Documents/Project/Virpluz/actionpro-p/.specify/templates/plan-template.md
- ✅ /Users/joeyip/Documents/Project/Virpluz/actionpro-p/.specify/templates/spec-template.md
- ✅ /Users/joeyip/Documents/Project/Virpluz/actionpro-p/.specify/templates/tasks-template.md
Runtime guidance reviewed:
- ✅ /Users/joeyip/Documents/Project/Virpluz/actionpro-p/.github/copilot-instructions.md (already aligned)
- ✅ /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend/README.md (already aligned)
- ✅ /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Backend/README.md (feature-specific; no change required)
Follow-up TODOs:
- None
-->

# ActionPro Monorepo Constitution

本宪法为本仓库最高约束，适用于 spec / plan / tasks / implementation 全流程。

## Core Principles

### I. 产品流与范围声明

本仓库是多产品流 monorepo，而非单一楼面图项目。每个 feature spec 必须明确声明所属产品流，且仅适用相应规则：

- `floorplan-analysis`：建筑平面图分析、面积计算、几何与 OCR 流水线。
- `renovation-portal`：香港装修平台前端、合同、进度、风险、支付、证据与工作流。
- `shared-contracts-tooling`：跨前后端共享契约、模板、脚本与开发工具。

任何计划若未声明产品流，视为不合规。任何产品流不得以不相关产品的领域约束阻塞自身交付。

### II. 架构边界与契约先行

实现必须遵守既有 monorepo 边界：

- 后端位于 `Backend/`，采用 FastAPI + Poetry，路由放在 `Backend/app/routers`，领域逻辑放在 `Backend/app/services`。
- 前端位于 `Frontend/`，采用 React + TypeScript + Vite，功能模块按 `Frontend/src/features` 分层。
- 禁止无批准的云端付费 API 依赖。
- 对外或跨层数据交互必须先有契约：真实 API 契约或 mock 契约均可，但字段、状态与约束必须文档化到 `specs/<feature>/contracts/`。

Mock-first 允许，但 mock 契约必须保持可替换性，不得写成与未来真实接口完全不同的临时结构。

### III. 交付顺序按变更风险治理

默认规则仍为先 backend、后 frontend，但该规则按变更风险而非按产品类型僵化执行：

- 当 feature 会引入或变更后端域模型、后端验证、API 契约、持久化语义或关键计算逻辑时，必须先完成 backend 或至少先冻结后端契约。
- 当 feature 明确为前端原型、mock-first 验证、纯展示层、纯交互层，且不会改变后端行为时，可采用 frontend-first 作为受控例外。
- 采用 frontend-first 例外时，plan 的 Constitution Check 必须写明：例外原因、未变更的 backend 边界、对应 mock 契约位置、以及后续真实集成验证任务。

任何计划不得把例外写成普通 PASS；必须明确为 `PASS (Exception)` 或等价说明并引用本条。

### IV. 产品流专则

`floorplan-analysis` 产品流必须遵守 Unified 主路线：

1. Validate + Load
2. Resize + Preprocess
3. Main Body Segmentation（SAM2）
4. Room Split（A+B+C）
5. Polygon + OCR + Area + Response

其附加铁律：

- 默认 `close_doors=true` 时，主路径在 `polygon` 生成后执行 post-fix 门形修复。
- legacy `closed_wall_mask` 仅用于兼容/回归，不得作为默认主路径。
- OCR 不得影响 SAM2 分割。
- v1.1 主标定为用户提交总建筑面积；比例尺 OCR/手动标定不属于 v1.1 必交付。
- 共享墙段在数据层必须保持全局唯一；主图、侧栏、数值列表必须使用同一几何源。

`renovation-portal` 产品流必须遵守：

- 法务、风险、付款、进度、证据语义必须与对应 spec 保持一致，不得在 UI 层私自改义。
- 前端 mock-first feature 必须通过契约驱动开发，确保时间轴、打卡、预警、验收、付款等状态可平滑替换为真实 API。
- 语言、标签、状态名称必须以香港装修语境与既有产品规范为准。

### V. 验证、证据与文档同步

实现必须附带与风险匹配的验证证据：

- 后端变更必须有 `Backend/tests/` 下的 pytest 回归测试，特别是关键路径、契约与计算逻辑。
- 前端变更至少必须运行 lint、相关 unit/integration 测试与构建验证；高交互工作区还应补充性能或可读性证据。
- 若 spec 定义了可量化 Success Criteria，则 tasks 必须包含对应验证任务，不得只写实现任务。
- 若 feature 使用 mock 契约，则 tasks 必须包含至少一项契约一致性验证任务。
- 每次功能变更后，必须同步更新 `specs/` 文档；若原则变化，必须同步检查并按需更新 `.specify/templates/` 与相关指导文件。

## Delivery Workflow

所有计划在实现前必须通过 Constitution Check，并至少回答下列问题：

1. 该 feature 属于哪个产品流。
2. 是否变更 backend 契约或关键域语义。
3. 是否采用 frontend-first 例外；若是，依据何条、为何安全。
4. 对应的契约文件、验证任务与交付证据在哪里。

若上述任一项缺失，计划不得视为通过。

## Governance

- Amendment：通过 `/speckit.constitution` 执行修订，并在文件顶部记录 Sync Impact Report。
- Versioning：采用语义化版本。产品范围重定义、核心原则重写、默认流程治理方式改变属于 MAJOR；新增原则或新增约束属于 MINOR；澄清与措辞修正属于 PATCH。
- Compliance：审查 spec / plan / tasks 时，必须区分 `PASS`、`PASS (Exception)`、`FAIL` 三种状态；`PASS (Exception)` 仅在本宪法明确允许时成立。

## Related Documents

- `/Users/joeyip/Documents/Project/Virpluz/actionpro-p/.github/copilot-instructions.md`
- `/Users/joeyip/Documents/Project/Virpluz/actionpro-p/specs/003-floorplan-v1-1-unified/spec.md`
- `/Users/joeyip/Documents/Project/Virpluz/actionpro-p/specs/004-contract-management-page/spec.md`
- `/Users/joeyip/Documents/Project/Virpluz/actionpro-p/.specify/memory/measurement-calibration-policy.md`
- `/Users/joeyip/Documents/Project/Virpluz/actionpro-p/.specify/memory/pipeline-flow-and-issues.md`

**Version**: 4.0.0 | **Ratified**: 2026-03-13 | **Last Amended**: 2026-04-02
