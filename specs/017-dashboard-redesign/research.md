# Research: Dashboard 重新设计 — Phase 0 调研结论

**Branch**: `017-dashboard-redesign` | **Date**: 2026-04-13

---

## 调研问题与结论

### R-001：项目（Project）数据结构与来源

**问题**: "项目"在现有系统中如何表示？项目选择器的数据从哪里来？

**调研结果**:
- 现有 store (`UiRuntimeState`) 有 `activeProjectId: string`，当前默认值为 `'proj-hk-001'`，持久化到 `localStorage['owner.activeProjectId']`。
- `ownerFixtures.ts` 有 `PROJECT_VARIANTS` fixture，结构为 `Record<string, OwnerDashboardFixture>`，包含 `projects: Project[]` 数组供项目选择器展示。
- `selectOwnerDashboardFixture(activeProjectId)` 根据 `activeProjectId` 从 fixture 取对应数据集。
- 项目选择器直接消费 `fixture.projects` 数组 + store 的 `activeProjectId`。

**决策**: 项目列表来自 `ownerFixtures.ts` 的 `projects` 数组（现有 fixture 扩展）；切换时调用 `setActiveProjectId()` 写入 store + localStorage。无需新增后端接口。

**替代方案**: 从后端 API 拉取项目列表 → 拒绝（当前无此 API，属于未来集成任务）。

---

### R-002：三大流程步骤完成状态的推断方式

**问题**: 如何判断面积计算、选择装修方案、预算报价各步骤是否完成？

**调研结果**:
- 当前 `UiRuntimeState` **没有**步骤完成字段（`areaCalcDone` 等均不存在）。
- 各步骤完成的痕迹均落在 `localStorage`：
  - **步骤①（面积计算）**: `AreaCalculationPage` 在分析完成后写入 `localStorage['active-budget-analysis']`（JSON 对象）→ 存在且可解析 = 完成
  - **步骤②（选择装修方案）**: `RenovationSelectionPage` 调用 `saveSelectionToBudgetPayload()` 写入 `localStorage['selection-to-budget-payload']`（JSON 对象）→ 存在且可解析 = 完成
  - **步骤③（预算报价）**: 现有页面**未发现**明确的"budget saved"键 → 需新增 `localStorage['budget-quote-saved']` 键，由 `BudgetQuotePage` 在生成/保存报价后写入
- 触发"项目未开始"的条件：**三步全部未完成**（非任意一步未完成）

**决策**: 新建 hook `useWorkflowStepStatus` 专门读取三个 localStorage 键并返回各步骤布尔值 + 派生出的 `projectNotStarted` 标志。步骤③需同时在 `BudgetQuotePage` 增加一行 `localStorage.setItem('budget-quote-saved', '1')` 写入（最小侵入）。

**替代方案**: 在 `UiRuntimeState` 新增步骤完成字段 → 拒绝（会污染全局 UI store，与现有 store 职责不符）。

---

### R-003：饼图数据来源（Progress Tracking 节点完成状态）

**问题**: "绿色节点"在代码中对应哪个字段？数据从哪个 hook/service 读取？

**调研结果**:
- **工序级完成**: `WorkItemTimeline.status === 'completed'`（来自 `features/progress/types/timeline.ts`）
- **节点级完成**: `TimelineNodeDetail.isCompleted === true`（来自后端 API 的 `NodeCompletionMap`，在 `ProgressTrackingPage` 的 `nodeCompletionMap` state 中维护）
- 当前 `useProgressTrackingState` hook 的 `timeline` 由 `generateMockTimeline`（mock）生成，数据中含 `workItems[].status`。
- Dashboard 要展示的是**整个项目的施工完成度**，更贴近工序级（`WorkItemTimeline.status`）：已完成工序数 ÷ 总工序数。

**决策**:
- 饼图计算：`completedCount = workItems.filter(w => w.status === 'completed').length`；`totalCount = workItems.length`
- 数据来源：重用现有 `useProgressTrackingState` hook（仅调用 `generate()` 并读取 `timeline.workItems`），无需新建 mock 或 API
- 若 `totalCount === 0`（时间线尚未生成），显示"暂无进度数据"而非 0/0

**替代方案**: 使用 `NodeCompletionMap`（节点级）→ 可行但粒度过细（每工序每天一个节点），数值会显示"已完成 12 个格 / 共 90 格"，不符合业务语义。

---

### R-004：饼图实现方式（是否引入图表库）

**问题**: 用原生 SVG 还是引入 Recharts / Chart.js？

**调研结果**:
- 当前 `package.json` 不含任何图表库。
- 饼图只需展示两个扇区（已完成 vs 未完成），逻辑极简：一个 SVG `<circle>` + `stroke-dasharray` / `stroke-dashoffset` 即可实现环形图，代码约 30 行。
- 引入 Recharts：约 +40KB gzip；引入 Chart.js：约 +60KB gzip。

**决策**: 使用原生 SVG 环形图（两色圆弧），不引入第三方图表库。

---

### R-005：i18n 新增 key 的方式

**问题**: 新 dashboard key 应放在哪个 namespace？格式如何？

**调研结果**:
- `messages.ts` 有 `ui` 和 `legal` 两个顶层 namespace，`ui` 已有大量 dashboard 相关 key（`topNavProjects`、`sideNavProgress` 等）。
- `MessageEntry = Record<'zh-HK' | 'zh-CN' | 'en', string>`，三语言必须同时提供。
- `resolveMessage(key, locale, 'ui')` 为标准调用方式。

**决策**: 新 key 全部加入 `messages.ui` namespace，命名前缀为 `dashboard`（如 `dashboardProjectNotStarted`、`dashboardCompletedOf`、`dashboardStepAreaCalc` 等）。

---

### R-006：项目选择器中的"项目"展示字段

**问题**: 项目选择器需要展示什么信息来区分不同项目？

**调研结果**:
- `ownerFixtures.ts` 中 `Project` 类型需检查，但从上下文推断有 `id`（string）和名称字段。
- 实际业务语境：每个项目 = 一套新房子的 Floorplan 分析。区分字段应为**房屋地址或项目名称** + **创建日期**。

**决策**: `fixture.projects` 数组中每个 project 至少提供 `id: string`、`name: string`（地址/项目名）；选择器展示 `name`，激活态根据 `activeProjectId === project.id` 判断。如现有 fixture 字段不足，在 `ownerFixtures.ts` 中补充 mock 数据。

---

## 决策汇总

| 编号 | 决策 | 理由 |
|------|------|------|
| D-001 | 项目列表来自 `ownerFixtures.ts` fixture | 无后端 API，mock-first 安全 |
| D-002 | 步骤完成用 `useWorkflowStepStatus` hook 读 localStorage | 最小侵入，不污染全局 store |
| D-003 | 步骤③需在 `BudgetQuotePage` 新增一行 `setItem('budget-quote-saved', '1')` | 最小改动，单点写入 |
| D-004 | 饼图数据 = `WorkItemTimeline.status === 'completed'` 工序级计数 | 业务语义最贴近 |
| D-005 | 原生 SVG 环形图，不引入图表库 | 零依赖，bundle 友好 |
| D-006 | 新 i18n key 全部加入 `messages.ui` namespace，前缀 `dashboard` | 与现有惯例一致 |
