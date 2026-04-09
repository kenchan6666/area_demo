# Tasks: 选择装修页面与文档报价映射

**Input**: Design documents from `C:\Users\yat nam\action-p\specs\011-renovation-selection-page\`  
**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: 本特性未要求 TDD 先写失败测试；但根据宪法要求，包含契约一致性验证任务。  
**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- 每条任务包含明确文件路径

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 建立“选择装修”功能目录与基础壳层，确保后续任务有稳定落点。

- [X] T001 创建功能目录与基础文件骨架于 `Frontend/src/features/renovation-selection/`（`RenovationSelectionPage.tsx`、`renovationSelection.css`、`types.ts`、`constants.ts`）
- [X] T002 在 `Frontend/src/features/renovation-selection/constants.ts` 定义本功能 localStorage key、固定模块 key 与默认策略常量
- [X] T003 [P] 在 `Frontend/src/features/renovation-selection/renovationSelection.css` 建立与现有 `portal-card` 风格一致的页面基础样式令牌与布局类

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 完成所有用户故事共用的数据、映射与计价基础能力。  
**⚠️ CRITICAL**: 本阶段完成前，不进入任何用户故事实现。

- [X] T004 在 `Frontend/src/types/domain.ts` 增加 `RenovationModule`、`RenovationOption`、`SelectionState`、`SelectionToBudgetPayload` 等共享类型
- [X] T005 在 `Frontend/src/features/renovation-selection/data/quoteCatalog.ts` 建立从 XLS 抽取后的项目目录数据（含房间项、水工程、电工程、直接费用）
- [X] T006 [P] 在 `Frontend/src/features/renovation-selection/roomAliasMap.ts` 实现白名单映射与歧义待确认规则（含 `masterbed/bed/kit`）
- [X] T007 [P] 在 `Frontend/src/features/renovation-selection/pricingEngine.ts` 实现单位驱动计价核心（面积规则、数量规则、四舍五入到 2 位）
- [X] T008 在 `Frontend/src/features/renovation-selection/storage.ts` 实现选择状态持久化读写与版本兼容处理
- [X] T009 在 `Frontend/src/features/renovation-selection/payloadMapper.ts` 实现 `selection-to-budget` 契约映射（含 `effective_selected_count`）

**Checkpoint**: Foundation ready - 用户故事可开始并行实现

---

## Phase 3: User Story 1 - 按房间选择装修项 (Priority: P1) 🎯 MVP

**Goal**: 在面积计算与预算报价之间提供“选择装修”页，按房间与固定模块展示全部可选项。  
**Independent Test**: 从面积分析进入新页面，可看到固定模块 + 条件房间模块，且每项支持勾选/取消。

### Implementation for User Story 1

- [X] T010 [US1] 在 `Frontend/src/features/renovation-selection/RenovationSelectionPage.tsx` 搭建页面主结构（头部、模块区、底部操作区）
- [X] T011 [P] [US1] 在 `Frontend/src/features/renovation-selection/components/ModuleSection.tsx` 实现模块卡片组件（固定模块与房间模块共用）
- [X] T012 [P] [US1] 在 `Frontend/src/features/renovation-selection/components/OptionRow.tsx` 实现选项行组件（勾选框、名称、单位、提示区）
- [X] T013 [US1] 在 `Frontend/src/features/renovation-selection/RenovationSelectionPage.tsx` 接入分析结果并生成“固定显示 + 条件显示”模块列表
- [X] T014 [US1] 在 `Frontend/src/features/renovation-selection/RenovationSelectionPage.tsx` 集成 `roomAliasMap.ts` 并显示“待确认映射”提示区
- [X] T015 [US1] 在 `Frontend/src/routes/index.tsx` 注册 `/renovation-selection` 路由并接入现有 RouteShell
- [X] T016 [US1] 在 `Frontend/src/features/area-calculation/AreaCalculationPage.tsx` 调整流程入口为跳转至 `/renovation-selection`
- [X] T017 [US1] 在 `Frontend/src/features/renovation-selection/renovationSelection.css` 完成页面视觉对齐（卡片、按钮、列表、禁用态）

**Checkpoint**: User Story 1 可独立演示并通过手动验收

---

## Phase 4: User Story 4 - 按单位与面积规则自动计价 (Priority: P1)

**Goal**: 正确实现数量与金额计算规则，包括默认数量、精度限制、门禁条件与明细展示。  
**Independent Test**: 平方米项按面积自动算，非平方米项默认 0 且勾选后必须填数量；至少 1 个有效计价项才可进入预算。

### Implementation for User Story 4

- [X] T018 [US4] 在 `Frontend/src/features/renovation-selection/pricingEngine.ts` 实现“平方米按面积自动数量”规则（房间面积/整屋面积分流）
- [X] T019 [US4] 在 `Frontend/src/features/renovation-selection/RenovationSelectionPage.tsx` 实现“非平方米默认数量=0，勾选后必填数量>0”
- [X] T020 [US4] 在 `Frontend/src/features/renovation-selection/pricingEngine.ts` 实现数量精度校验（`项/套/个` 整数，`米` 1 位小数）
- [X] T021 [US4] 在 `Frontend/src/features/renovation-selection/pricingEngine.ts` 实现每项金额与总价四舍五入保留 2 位小数
- [X] T022 [US4] 在 `Frontend/src/features/renovation-selection/RenovationSelectionPage.tsx` 实现预算按钮门禁（`effective_selected_count > 0`）与阻塞提示
- [X] T023 [US4] 在 `Frontend/src/features/renovation-selection/components/OptionRow.tsx` 增加单价/数量/金额/来源模块展示列
- [X] T024 [US4] 在 `Frontend/src/features/renovation-selection/storage.ts` 与 `RenovationSelectionPage.tsx` 完成状态持久化与回填

**Checkpoint**: User Story 4 可独立验证计价正确性与入口门禁

---

## Phase 5: User Story 2 - 配置每项装修档位 (Priority: P2)

**Goal**: 提供“勾选后展开”的高/中/低档位交互，并与选择状态一体化保存。  
**Independent Test**: 勾选后可选档位，未勾选不可选；切换档位不改变金额。

### Implementation for User Story 2

- [X] T025 [US2] 在 `Frontend/src/features/renovation-selection/components/TierSelector.tsx` 实现高/中/低选择控件
- [X] T026 [US2] 在 `Frontend/src/features/renovation-selection/components/OptionRow.tsx` 实现“仅勾选后可展开档位”交互逻辑
- [X] T027 [US2] 在 `Frontend/src/features/renovation-selection/RenovationSelectionPage.tsx` 与 `storage.ts` 记录并恢复档位状态
- [X] T028 [US2] 在 `Frontend/src/features/renovation-selection/pricingEngine.ts` 明确档位仅作展示字段，不参与金额计算

**Checkpoint**: User Story 2 可独立验证档位交互与金额稳定性

---

## Phase 6: User Story 3 - 使用文档价格进入预算页 (Priority: P3)

**Goal**: 将选择结果可靠传递到预算页，仅展示已选且有效计价项的明细与总价。  
**Independent Test**: 进入预算页后可见明细（单价/单位/数量/金额/来源），且与选择页计算一致。

### Implementation for User Story 3

- [X] T029 [US3] 在 `Frontend/src/features/renovation-selection/payloadMapper.ts` 生成符合契约的 `SelectionToBudgetPayload`
- [X] T030 [US3] 在 `Frontend/src/features/renovation-selection/RenovationSelectionPage.tsx` 实现“进入预算报价”动作并写入 payload
- [X] T031 [US3] 在 `Frontend/src/features/budget/BudgetQuotePage.tsx` 接入新 payload，改为仅渲染已选且有效项
- [X] T032 [US3] 在 `Frontend/src/features/budget/BudgetQuotePage.tsx` 增加来源模块汇总与总价展示（2 位小数）
- [X] T033 [US3] 在 `Frontend/src/features/budget/BudgetQuotePage.tsx` 实现 payload 缺失/无效时的回退与提示（返回选择页）

**Checkpoint**: User Story 3 可独立完成“选择 -> 报价”的闭环

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 契约一致性验证、回归覆盖与交付收尾。

- [X] T034 [P] 在 `Frontend/tests/unit/features/renovation-selection/pricingEngine.test.ts` 补充计价规则单测（默认数量、精度、四舍五入）
- [X] T035 [P] 在 `Frontend/tests/integration/budget/selectionBudgetContract.test.tsx` 补充 `selection-to-budget` 契约一致性验证
- [X] T036 在 `Frontend/tests/integration/budget/selectionEntryGate.test.tsx` 验证“有效计价项门禁”与预算入口行为
- [X] T037 在 `specs/011-renovation-selection-page/quickstart.md` 记录本特性验证步骤与执行结果占位（lint/test/build）

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 无依赖，可立即开始
- **Foundational (Phase 2)**: 依赖 Phase 1，阻塞所有用户故事
- **User Stories (Phase 3-6)**: 依赖 Foundational 完成后可并行；推荐顺序 `US1 -> US4 -> US2 -> US3`
- **Polish (Phase 7)**: 依赖目标用户故事完成

### User Story Dependencies

- **US1 (P1)**: 仅依赖 Foundation，可先交付 MVP 页面骨架
- **US4 (P1)**: 依赖 US1 的页面容器与基础交互，提供核心计价能力
- **US2 (P2)**: 依赖 US1 的选项行交互，不依赖 US3
- **US3 (P3)**: 依赖 US1+US4 的有效选择与计价输出；与 US2 弱耦合

### Within Each User Story

- 先实现数据/规则，再接 UI 交互，再接跨页集成
- 每个故事完成后先执行其独立验收再进入下一优先级

### Parallel Opportunities

- `T003` 可与 `T001/T002` 并行
- `T006/T007` 可并行（不同文件）
- `T011/T012` 可并行（不同组件文件）
- `T034/T035` 可并行（不同测试文件）

---

## Parallel Example: User Story 1

```bash
# 并行实现 US1 组件层
Task: "T011 [US1] ModuleSection in Frontend/src/features/renovation-selection/components/ModuleSection.tsx"
Task: "T012 [US1] OptionRow in Frontend/src/features/renovation-selection/components/OptionRow.tsx"

# 并行完善 US1 样式与路由
Task: "T015 [US1] Route in Frontend/src/routes/index.tsx"
Task: "T017 [US1] Styles in Frontend/src/features/renovation-selection/renovationSelection.css"
```

---

## Parallel Example: User Story 4

```bash
# 并行实现核心规则
Task: "T020 [US4] Precision rules in Frontend/src/features/renovation-selection/pricingEngine.ts"
Task: "T023 [US4] Pricing columns in Frontend/src/features/renovation-selection/components/OptionRow.tsx"
```

---

## Parallel Example: User Story 3

```bash
# 并行实现预算消费与回退
Task: "T031 [US3] Consume payload in Frontend/src/features/budget/BudgetQuotePage.tsx"
Task: "T033 [US3] Fallback handling in Frontend/src/features/budget/BudgetQuotePage.tsx"
```

---

## Implementation Strategy

### MVP First (建议)

1. 完成 Phase 1 + Phase 2
2. 完成 Phase 3 (US1)
3. 完成 Phase 4 (US4)
4. **STOP and VALIDATE**：此时已具备可计价的“选择装修”MVP

### Incremental Delivery

1. `US1 + US4` 先上线（核心选择与计价）
2. 增加 `US2`（档位体验增强）
3. 增加 `US3`（预算页明细闭环）
4. 最后执行 Phase 7 统一回归与契约校验

### Notes

- [P] 仅用于无文件冲突且无前置依赖的任务
- 每条任务均绑定具体文件路径，便于 LLM 直接执行
- 若实现中新增文件，保持在 `Frontend/src/features/renovation-selection/` 与 `Frontend/tests/` 对应分层
