# Tasks: Dashboard 重新设计 — 项目进度总览

**Input**: Design documents from `/specs/017-dashboard-redesign/`  
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/ ✅ quickstart.md ✅

**Tests**: 无自动化测试任务（spec 未要求 TDD；验证通过 quickstart.md 手动流程）

**Organization**: 按 User Story 优先级组织，每个 Story 可独立实现和验证。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件，无未完成依赖）
- **[Story]**: 对应 spec.md 的 User Story（US1–US4）
- 所有路径以仓库根目录为基准

---

## Phase 1: Setup（共享基础设施）

**Purpose**: 创建新文件结构，不修改任何现有文件

- [x] T001 在 `Frontend/src/features/dashboard/` 下创建 `hooks/` 子目录（新建占位文件 `hooks/.gitkeep`）
- [x] T002 [P] 在 `specs/017-dashboard-redesign/contracts/` 确认两个 contract 文件已存在（`workflow-step-status.contract.ts`、`project-progress.contract.ts`）——无需修改，作为实现参照

---

## Phase 2: Foundational（阻断性前置任务）

**Purpose**: 所有 User Story 共用的基础，必须在任何 Story 开始前完成

**⚠️ CRITICAL**: 此阶段完成前不得开始任何 User Story 的实现

- [x] T003 在 `Frontend/src/i18n/messages.ts` 的 `messages.ui` 对象中新增 11 个 dashboard i18n key（`dashboardSelectProject`、`dashboardProjectNotStarted`、`dashboardCompletedOf`、`dashboardNoProgressData`、`dashboardStepAreaCalc`、`dashboardStepRenovation`、`dashboardStepBudget`、`dashboardStepCompleted`、`dashboardStepPending`、`dashboardViewProgress`、`dashboardNoProject`、`dashboardGoToAreaCalc`），三语言（zh-HK / zh-CN / en）必须同时提供，参考 quickstart.md Step 1 中的文案

- [x] T004 [P] 在 `Frontend/src/features/dashboard/ownerFixtures.ts` 中扩展 `PROJECT_VARIANTS` fixture，确保至少包含 2 个不同 `id` 的项目条目（用于验证项目切换功能），每个项目含 `id: string`、`name: string`（房屋地址/项目名）、可选 `createdAt?: string`

- [x] T005 在 `Frontend/src/features/budget/BudgetQuotePage.tsx` 中找到报价生成/确认成功的回调逻辑，添加一行 `localStorage.setItem('budget-quote-saved', '1')`，标记预算步骤完成（最小侵入，单点写入）

- [x] T006 新建 `Frontend/src/features/dashboard/hooks/useWorkflowStepStatus.ts`，实现 `WorkflowStepStatus` 接口（字段：`areaCalcDone`、`renovationDone`、`budgetDone`、`projectNotStarted`），读取三个 localStorage 键（`active-budget-analysis` JSON 可解析 → `areaCalcDone`；`selection-to-budget-payload` JSON 可解析 → `renovationDone`；`budget-quote-saved === '1'` → `budgetDone`），所有读取用 try/catch 包裹，异常时返回 false，`projectNotStarted = !areaCalcDone && !renovationDone && !budgetDone`

**Checkpoint**: Foundation ready — T003-T006 完成后，所有 User Story 的实现可以并行开始

---

## Phase 3: User Story 1 — 查看项目总体进度（Priority: P1）🎯 MVP

**Goal**: 用户打开 /dashboard 能立即看到当前项目的 SVG 环形饼图和进度摘要；三步未完成时摘要显示"项目未开始"

**Independent Test**: 清空 localStorage → 打开 `/dashboard` → 看到全灰饼图 + "项目未开始"文字；完成面积计算后返回 → 饼图更新，摘要变为"已完成 N 项 / 共 M 项"

### Implementation for User Story 1

- [x] T007 [P] [US1] 新建 `Frontend/src/features/dashboard/components/ProjectProgressPie.tsx`：
  - Props: `summary: { completedCount: number; totalCount: number; completionRate: number; hasData: boolean }`、`projectNotStarted: boolean`、`locale: SupportedLocale`
  - 实现原生 SVG 环形图（`<circle>` + `stroke-dasharray`），两色：已完成用 `var(--brand-primary)`，未完成用 `var(--b-200)`，半径 40，strokeWidth 12
  - 环形中央显示完成百分比（Math.round(completionRate * 100)%）
  - 旁边摘要文字：`projectNotStarted` → `resolveMessage('dashboardProjectNotStarted', locale, 'ui')`；否则 → `resolveMessage('dashboardCompletedOf', locale, 'ui')` 并替换 {n}/{m} 占位符
  - `!summary.hasData` → 不渲染 SVG，显示 `resolveMessage('dashboardNoProgressData', locale, 'ui')` 提示文字

- [x] T008 [US1] 重写 `Frontend/src/features/dashboard/OwnerDashboardPage.tsx`：
  - 移除全部现有内容（`OwnerSummaryCards`、`ChatbotMobilePanel`、`RiskBanner`、`ContractorInfoCard`、`QuickToolsRail`、`QuickToolActionPanel` 等）
  - 保留 `OwnerTopNav` 子组件（含语言切换）
  - 引入 `useWorkflowStepStatus()` 获取步骤状态
  - 引入 `useProgressTrackingState()` 调用 `generate()`，从 `timeline.workItems` 计算 `ProjectProgressSummary`（使用 `computeProjectProgressSummary` 纯函数，参考 `contracts/project-progress.contract.ts`）
  - 引入并渲染 `ProjectProgressPie`（此阶段其他组件用 `null` 占位）
  - 添加 loading/error 状态处理：加载中显示 spinner 或灰色骨架，失败显示错误提示

**Checkpoint**: User Story 1 完成 — 饼图、摘要、"项目未开始"逻辑均可独立验证

---

## Phase 4: User Story 2 — 切换查看不同项目（Priority: P2）

**Goal**: 用户可在 Dashboard 顶部的项目选择器中切换项目，切换后饼图和所有状态数据自动刷新

**Independent Test**: 在 fixture 中准备 2 个项目 → 打开 `/dashboard` → 通过选择器切换到另一个项目 → 确认 `activeProjectId` 变化（可通过 localStorage 或 React DevTools 验证）

### Implementation for User Story 2

- [x] T009 [P] [US2] 新建 `Frontend/src/features/dashboard/components/ProjectSelectorPanel.tsx`：
  - Props: `projects: Array<{ id: string; name: string; createdAt?: string }>`、`activeId: string`、`onSelect: (id: string) => void`
  - 渲染 `<select>` 下拉或列表，高亮当前激活项目（`value={activeId}`）
  - 无项目时渲染空状态：`resolveMessage('dashboardNoProject', locale, 'ui')` + 跳转到 `/area-calculation` 的链接（使用 `resolveMessage('dashboardGoToAreaCalc', locale, 'ui')`）
  - 标签文字：`resolveMessage('dashboardSelectProject', locale, 'ui')`

- [x] T010 [US2] 在 `Frontend/src/features/dashboard/OwnerDashboardPage.tsx` 中集成 `ProjectSelectorPanel`：
  - 从 `useUiStore()` 读取 `runtimeState.activeProjectId` 和 `setActiveProjectId`
  - 从 `ownerFixtures.ts` 的 `selectOwnerDashboardFixture(activeProjectId).projects` 获取项目列表
  - 将 `ProjectSelectorPanel` 渲染在页面顶部（OwnerTopNav 下方）
  - `onSelect` 回调调用 `setActiveProjectId(id)`，触发 store 更新 → 所有消费 `activeProjectId` 的子组件自动重渲染（包括 `ProjectProgressPie`）

**Checkpoint**: User Story 2 完成 — 项目切换可独立验证（切换后 URL query `?project=xxx` 或 localStorage 值可观察到变化）

---

## Phase 5: User Story 3 — 查看三大流程步骤完成状态（Priority: P2）

**Goal**: 用户在饼图下方看到三个步骤卡片，各自显示 ✓ 或 ○ 完成状态

**Independent Test**: 清空 `active-budget-analysis` → 步骤①显示未完成；重新完成面积计算 → 返回 Dashboard → 步骤①出现 ✓

### Implementation for User Story 3

- [x] T011 [P] [US3] 新建 `Frontend/src/features/dashboard/components/WorkflowStepList.tsx`：
  - Props: `stepStatus: WorkflowStepStatus`、`locale: SupportedLocale`
  - 渲染三行步骤，每行含：步骤序号、步骤名（`dashboardStepAreaCalc` / `dashboardStepRenovation` / `dashboardStepBudget`）、完成标记（已完成 → ✓ 绿色图标；未完成 → ○ 灰色图标）
  - 每行配上状态标签：已完成 → `resolveMessage('dashboardStepCompleted', locale, 'ui')`；未完成 → `resolveMessage('dashboardStepPending', locale, 'ui')`
  - 步骤行可点击（`onClick` 传入 `onStepClick?: (route: string) => void`，用于 US4 导航，此阶段可传空 handler）

- [x] T012 [US3] 在 `Frontend/src/features/dashboard/OwnerDashboardPage.tsx` 中集成 `WorkflowStepList`：
  - 将 `WorkflowStepList` 渲染在 `ProjectProgressPie` 下方
  - 传入已有的 `useWorkflowStepStatus()` 返回值（已在 T008 引入，无需重复调用）
  - 验证：三步状态与 localStorage 实际内容一致

**Checkpoint**: User Story 3 完成 — 步骤状态展示与饼图摘要联动均可独立验证

---

## Phase 6: User Story 4 — 快速跳转到对应模块（Priority: P3）

**Goal**: 用户点击步骤行或饼图区域可直接跳转到对应功能页面

**Independent Test**: 点击"面积计算"步骤 → 浏览器导航到 `/area-calculation`；点击进度按钮 → 导航到 `/progress`

### Implementation for User Story 4

- [x] T013 [P] [US4] 在 `Frontend/src/features/dashboard/OwnerDashboardPage.tsx` 中引入 `useNavigate()`，定义步骤路由映射：
  ```ts
  const STEP_ROUTES = {
    areaCalc: '/area-calculation',
    renovation: '/renovation-selection',
    budget: '/budget',
  }
  ```
  将 `onStepClick` handler 传入 `WorkflowStepList`，实现 `navigate(route)`

- [x] T014 [US4] 在 `Frontend/src/features/dashboard/OwnerDashboardPage.tsx` 中添加"查看进度详情"按钮/链接：
  - 文案：`resolveMessage('dashboardViewProgress', locale, 'ui')`
  - 点击 → `navigate('/progress')`
  - 放置在饼图下方或步骤列下方，视觉上作为次要按钮（`button` 或 `<Link>`）

**Checkpoint**: User Story 4 完成 — 所有点击跳转可独立验证

---

## Phase 7: Polish & 边界处理

**Purpose**: 空状态、响应式、类型检查、i18n 验证

- [x] T015 [P] 在 `Frontend/src/features/dashboard/OwnerDashboardPage.tsx` 中处理边界场景：无项目时（`projects.length === 0`）渲染 `ProjectSelectorPanel` 的空状态而非饼图和步骤列；进度数据加载失败时在饼图区域显示错误 inline 提示（非页面级报错）

- [x] T016 [P] 在 `Frontend/src/features/dashboard/` 目录下新建或更新 `dashboard.css`（或利用现有 CSS 变量），为以下元素添加响应式样式：项目选择器（移动端全宽）、饼图+摘要（移动端纵向堆叠）、步骤列（移动端触控友好，行高 ≥ 44px）

- [x] T017 在仓库根目录 `Frontend/` 下执行 `npx tsc --noEmit` 确认无 TypeScript 类型错误；修复所有报错（重点检查：`WorkflowStepStatus` 字段引用、`ProjectProgressSummary` 类型、i18n key 字符串字面量）

- [ ] T018 [P] 切换语言（zh-HK → en → zh-CN）验证 Dashboard 所有文案随语言切换更新，无 key 缺失（控制台无 `undefined` 输出）

- [ ] T019 按 `quickstart.md` 的"手动验证步骤"逐条执行完整验证流程（清空 localStorage → 逐步完成三步 → 确认饼图和摘要变化 → 确认项目切换 → 确认跳转）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 无依赖，立即开始
- **Phase 2 (Foundational)**: 依赖 Phase 1 — **阻断所有 User Story**
- **Phase 3 (US1)**: 依赖 Phase 2 完成（T006 → hook 存在）
- **Phase 4 (US2)**: 依赖 Phase 2 完成（T004 → fixture 数据）；可与 Phase 3 并行
- **Phase 5 (US3)**: 依赖 Phase 2 完成（T006 → hook 存在）；可与 Phase 3、4 并行
- **Phase 6 (US4)**: 依赖 Phase 5 完成（T011 → WorkflowStepList 存在 `onStepClick` prop）
- **Phase 7 (Polish)**: 依赖所有 User Story 完成

### User Story Dependencies

- **US1 (P1)**: Phase 2 完成后即可开始，无其他 Story 依赖
- **US2 (P2)**: Phase 2 完成后即可开始，与 US1 并行安全（不同组件文件）
- **US3 (P2)**: Phase 2 完成后即可开始，与 US1、US2 并行安全
- **US4 (P3)**: 必须在 US3 之后（需要 WorkflowStepList 的 `onStepClick` prop 已存在）

### Within Each User Story

- 新建组件（[P] 标记）→ 集成进主页面（顺序执行）
- `OwnerDashboardPage.tsx` 在各阶段逐步集成，避免同时编辑冲突

### Parallel Opportunities

- T003、T004、T005、T006 均在不同文件，可同时执行（Phase 2 内部并行）
- T007（ProjectProgressPie）和 T009（ProjectSelectorPanel）和 T011（WorkflowStepList）均在不同新文件，可同时创建
- T016（CSS）、T018（i18n 验证）可与其他 Polish 任务并行

---

## Parallel Example: Phase 2 Foundational

```text
# 可并行执行：
Task T003: 新增 i18n key 到 Frontend/src/i18n/messages.ts
Task T004: 扩展 ownerFixtures.ts fixture 数据
Task T005: 在 BudgetQuotePage.tsx 添加 localStorage.setItem

# T006 须在独立任务中完成（新文件，但逻辑上顺序完成后再开始 Story 阶段）:
Task T006: 新建 useWorkflowStepStatus.ts hook
```

## Parallel Example: Phase 3-5 组件创建（Foundation 完成后）

```text
# 可同时开始的新文件创建：
Task T007: 新建 ProjectProgressPie.tsx
Task T009: 新建 ProjectSelectorPanel.tsx
Task T011: 新建 WorkflowStepList.tsx

# 然后顺序集成：
Task T008: 重写 OwnerDashboardPage.tsx（集成 ProjectProgressPie）
Task T010: 在 OwnerDashboardPage.tsx 集成 ProjectSelectorPanel
Task T012: 在 OwnerDashboardPage.tsx 集成 WorkflowStepList
```

---

## Implementation Strategy

### MVP First（仅 User Story 1）

1. 完成 Phase 1 Setup
2. 完成 Phase 2 Foundational（T003–T006）—— 阻断性，必须先完成
3. 完成 Phase 3 User Story 1（T007–T008）
4. **停下来验证**：清空 localStorage → 打开 `/dashboard` → 确认饼图 + "项目未开始"逻辑正常
5. 如果验证通过，继续 P2/P3 Stories

### Incremental Delivery

1. Phase 1 + 2 → 基础就绪
2. Phase 3（US1）→ 饼图 MVP 可演示
3. Phase 4（US2）→ 项目切换可演示
4. Phase 5（US3）→ 步骤状态可演示
5. Phase 6（US4）→ 导航跳转可演示
6. Phase 7 → 完善边界和样式，准备上线

---

## Notes

- `[P]` 任务 = 不同文件，无阻断依赖，可并行
- `[Story]` 标签 = 对应 spec.md 中的 User Story 编号，便于追溯
- 每个 Story 都应独立可测试，完成后停下来验证再继续
- `OwnerDashboardPage.tsx` 是核心集成点，各 Phase 逐步修改，避免冲突
- 所有 CSS 变量（`--brand-primary`、`--b-200` 等）沿用现有设计系统，不新建 token
- 契约文件 (`specs/017-dashboard-redesign/contracts/`) 作为参照，不引入运行时 bundle
