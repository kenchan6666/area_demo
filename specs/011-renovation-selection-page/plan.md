# Implementation Plan: 选择装修页面与文档报价映射

**Branch**: `011-renovation-selection-page` | **Date**: 2026-04-09 | **Spec**: `C:\Users\yat nam\action-p\specs\011-renovation-selection-page\spec.md`  
**Input**: Feature specification from `C:\Users\yat nam\action-p\specs\011-renovation-selection-page\spec.md`

## Summary

在“面积计算”与“预算报价”之间新增“选择装修”页，按房间与固定模块（水工程、电工程、直接费用）展示 XLS 项目，支持勾选与档位选择（不影响价格），并按单位规则计算数量与金额：平方米项目按面积自动计算，非平方米项目默认数量为 0，勾选后必须填写数量。  
预算入口采用“有效计价项门禁”：至少 1 个已勾选且数量 > 0 的项目才能进入预算页；金额展示与汇总统一四舍五入到 2 位小数。前端风格需匹配现有页面体系。

## Technical Context

**Product Stream**: renovation-portal  
**Language/Version**: TypeScript 5.9 + React 19（Frontend）；Python 3.12（Backend，当前阶段不改行为）  
**Primary Dependencies**: React Router、Vite、Vitest、FastAPI（现有）  
**Storage**: 前端 `localStorage`（页面间状态持久化）；现有后端存储不新增  
**Testing**: Frontend `eslint + vitest(unit/integration) + vite build`；必要时补充契约测试  
**Target Platform**: Web（桌面优先，兼容移动端布局）  
**Project Type**: Monorepo Web Application（Frontend + Backend）  
**Performance Goals**: 数量/勾选/档位变更后 1 秒内完成可见重算；页面交互保持 60fps 主观流畅  
**Constraints**: 档位不影响价格；非平方米项目勾选后必须填数量；`项/套/个` 整数、`米` 1 位小数；金额统一保留 2 位小数  
**Scale/Scope**: 单次分析结果约 5-30 个房间模块与 50-200 个报价项；仅覆盖 owner 报价流程链路

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 产品流与范围声明**: **PASS**  
  - 明确归属 `renovation-portal`，不引入 `floorplan-analysis` 主路径改造。
- **II. 架构边界与契约先行**: **PASS**  
  - 前端改动限定在 `Frontend/src/features` 与路由；跨页面数据交互先输出契约到 `specs/011-renovation-selection-page/contracts/`。
- **III. 交付顺序按变更风险治理**: **PASS (Exception)**  
  - 采用 frontend-first：本特性不变更后端域模型、后端验证与 API 语义。  
  - 安全性依据：仅新增前端页面与计价展示逻辑，后端边界保持不变。  
  - mock/契约位置：`specs/011-renovation-selection-page/contracts/selection-to-budget-contract.md`。  
  - 后续真实集成验证任务将包含于 `/speckit.tasks`。
- **IV. 产品流专则（renovation-portal）**: **PASS**  
  - 保持香港装修语境文案与状态语义；不在 UI 层改写法务/支付等既有语义。
- **V. 验证、证据与文档同步**: **PASS**  
  - 本计划包含 lint/test/build 与契约一致性验证，且已同步 spec/plan/research/data-model/quickstart/contracts。

**Post-Design Re-check**: **PASS**  
Phase 1 设计产物（data model、contracts、quickstart）已覆盖边界、契约和验证路径，无新增宪法冲突。

## Project Structure

### Documentation (this feature)

```text
specs/011-renovation-selection-page/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── selection-to-budget-contract.md
└── tasks.md                # 后续由 /speckit.tasks 生成
```

### Source Code (repository root)

```text
Backend/
├── app/
│   ├── routers/
│   │   ├── analyze.py
│   │   └── budget.py
│   ├── services/
│   └── schemas.py
└── tests/

Frontend/
├── src/
│   ├── routes/index.tsx
│   ├── services/
│   │   └── budgetService.ts
│   ├── types/domain.ts
│   └── features/
│       ├── area-calculation/
│       ├── budget/
│       └── renovation-selection/     # 本特性新增
└── tests/
    ├── unit/
    └── integration/
```

**Structure Decision**: 使用现有 web monorepo 结构；本特性以 `Frontend/src/features/renovation-selection/` 为主，复用现有 area/budget 页面与状态传递方式，后端仅复用现有接口不做语义变更。

## Phase 0: Research Output

- 已生成：`C:\Users\yat nam\action-p\specs\011-renovation-selection-page\research.md`
- 结论：采用前端契约驱动 + 规则化计价模型，Technical Context 无未解决澄清项。

## Phase 1: Design & Contracts Output

- 已生成：`C:\Users\yat nam\action-p\specs\011-renovation-selection-page\data-model.md`
- 已生成：`C:\Users\yat nam\action-p\specs\011-renovation-selection-page\contracts\selection-to-budget-contract.md`
- 已生成：`C:\Users\yat nam\action-p\specs\011-renovation-selection-page\quickstart.md`
- Agent context 更新：通过脚本 `update-agent-context.ps1 -AgentType cursor-agent`

## Complexity Tracking

无需要豁免的额外复杂度项。
