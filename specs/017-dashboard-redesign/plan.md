# Implementation Plan: Dashboard 重新设计 — 项目进度总览

**Branch**: `017-dashboard-redesign` | **Date**: 2026-04-13 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/017-dashboard-redesign/spec.md`

---

## Summary

重新设计 `/dashboard` 页面（`OwnerDashboardPage`），替换全部现有内容，实现：

1. **项目选择器**：展示用户历史 Floorplan 分析记录，可切换激活项目
2. **进度饼图**：展示当前项目 Progress Tracking 中绿色（已完成）节点数 ÷ 总节点数
3. **三大流程步骤状态卡片**：面积计算 → 选择装修 → 预算报价，各自显示完成/未完成勾选标记
4. **"项目未开始"逻辑**：若三步均未完成，饼图摘要从"已完成 N 项"改为"项目未开始"
5. **全局 i18n**：所有固定 UI 文案通过现有 `resolveMessage` 系统支持简中/繁中/英文

**技术方向**：纯前端实现，Frontend-first 例外（见 Constitution Check），无后端变更，消费现有 localStorage 键与 mock 状态。

---

## Technical Context

**Language/Version**: TypeScript 5.x + React 19  
**Primary Dependencies**: React Router v6（现有）、Vite 5.x（现有）；饼图使用原生 SVG（无新第三方图表库引入）  
**Storage**: `localStorage`（现有键：`active-budget-analysis`、`selection-to-budget-payload`；新增：`budget-quote-saved`）  
**Testing**: Vitest（现有）；lint（ruff-equivalent: ESLint/TypeScript check via `tsc --noEmit`）  
**Target Platform**: Web（桌面 + 移动，现有 responsive 布局）  
**Project Type**: renovation-portal 前端功能页面  
**Performance Goals**: Dashboard 首屏 ≤ 3s（网络正常）；项目切换数据刷新 ≤ 2s  
**Constraints**: 无新云端 API 依赖；所有数据读取自 localStorage 和现有 mock hook；不得修改 `UiRuntimeState` store 类型（可读 `activeProjectId`、`locale`）  
**Scale/Scope**: 单前端功能页面重写；约 3–4 个新组件，1 个新 hook，多个新 i18n key

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 问题 | 答案 | 状态 |
|------|------|------|
| 1. 所属产品流 | `renovation-portal` | ✅ PASS |
| 2. 是否变更 backend 契约或关键域语义 | 否。本 feature 为纯前端重写，不新增/修改任何后端路由、模型或持久化语义 | ✅ PASS |
| 3. 是否采用 frontend-first 例外 | **是，PASS (Exception)**。依据：Constitution §III。原因：此 feature 明确为纯展示层 + 纯交互层，所有数据来自现有 localStorage 键和 mock 状态，不改变任何后端行为。未变更的 backend 边界：Progress Tracking API 保持不变（仍为 mock）；无新增后端接口。Mock 契约位置：`specs/017-dashboard-redesign/contracts/`。后续真实集成任务：见 tasks.md 中的"契约一致性验证"任务 | ✅ PASS (Exception §III) |
| 4. 契约文件、验证任务与交付证据 | Mock 契约在 `specs/017-dashboard-redesign/contracts/`；验证任务：lint + tsc build check；后续集成验证任务在 tasks.md | ✅ PASS |

**Constitution Check 通过，可进入 Phase 0。**

---

## Project Structure

### Documentation (this feature)

```text
specs/017-dashboard-redesign/
├── plan.md              ← 本文件
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
├── contracts/           ← Phase 1 output
│   ├── workflow-step-status.contract.ts
│   └── project-progress.contract.ts
└── tasks.md             ← Phase 2 output (由 /speckit.tasks 生成)
```

### Source Code (repository root)

```text
Frontend/
├── src/
│   ├── features/
│   │   └── dashboard/
│   │       ├── OwnerDashboardPage.tsx          ← 完全替换（保留文件名和导出名）
│   │       ├── components/
│   │       │   ├── ProjectSelectorPanel.tsx    ← 新增：项目选择器
│   │       │   ├── ProjectProgressPie.tsx      ← 新增：SVG 饼图 + 摘要
│   │       │   └── WorkflowStepList.tsx        ← 新增：三步流程状态列表
│   │       ├── hooks/
│   │       │   └── useWorkflowStepStatus.ts    ← 新增：读 localStorage 推断步骤完成
│   │       └── ownerFixtures.ts                ← 扩展：补充多项目 fixture 数据
│   └── i18n/
│       └── messages.ts                         ← 扩展：新增 dashboard 相关 i18n key
```

**Structure Decision**: 采用 Option 2 的前端子集。Backend 无变更，只操作 `Frontend/` 目录。新组件放入 `features/dashboard/components/`，新 hook 放入 `features/dashboard/hooks/`，保持现有 feature 分层惯例。

---

## Complexity Tracking

> **填写理由**：本 feature 采用 Frontend-first 例外，需说明。

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| Frontend-first 例外（Constitution §III） | 三大步骤完成状态和进度节点全部来自现有前端 localStorage + mock，无后端接口可等待；先上前端可验证 UX | 等待后端先行会无限期阻塞交付，且本 feature 明确不改变后端行为，风险极低 |
| 原生 SVG 饼图（非第三方图表库） | 饼图仅两个扇区（完成 / 未完成），逻辑极简；引入 Recharts/Chart.js 会增加 bundle 体积且无必要 | 第三方库 overhead 不合比例 |
