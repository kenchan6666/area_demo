# Tasks: 装修选项选择页

**Input**: Design documents from `/specs/013-renovation-selection/`  
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/ ✅ quickstart.md ✅

**Tests**: 不包含自动化测试任务（spec 未要求 TDD），验证通过 lint + build + quickstart.md 手动测试清单完成。

**Organization**: 按用户故事分阶段，每个阶段独立可测试。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件，无未完成依赖）
- **[Story]**: 对应 spec.md 中的用户故事编号

---

## Phase 1: Setup（共享基础结构）

**Purpose**: 创建新功能模块目录和类型定义，为所有用户故事解锁。

- [ ] T001 在 `Frontend/src/features/` 下创建 `renovation/` 目录和 `renovation/components/` 子目录
- [ ] T002 [P] 在 `Frontend/src/types/domain.ts` 末尾追加所有新类型：`WorkRoomType`、`PricingBasis`、`RenovationItem`、`RenovationSection`、`RoomRenovationModule`、`PersistedRenovationState`、`RenovationQuoteLineItem`（参考 data-model.md 完整定义）
- [ ] T003 [P] 创建 `Frontend/src/features/renovation/renovationData.ts`，包含：`detectWorkRoomType(roomName)` 函数、`buildRoomModules(analysis)` 函数、`RENOVATION_SECTIONS` 常量（全部工程项目数据，来自 spec.md 价格表，含 `isFixedModule` 标记）

**Checkpoint**: 类型和数据层就绪，可开始所有用户故事实现。

---

## Phase 2: Foundational（阻塞前提，必须先完成）

**Purpose**: 注册路由、修改导航目标，所有用户故事依赖此阶段。

**⚠️ CRITICAL**: 所有用户故事实现必须在此阶段完成后才能开始。

- [ ] T004 在 `Frontend/src/routes/index.tsx` 中：新增 `import { RenovationSelectionPage }` 声明，并在 `/area-calculation` 与 `/budget` 路由之间新增 `/renovation` 路由（使用 `RouteShell` + `RouteGuard`，参考 plan.md Project Structure 中的路由代码示例）
- [ ] T005 在 `Frontend/src/features/area-calculation/AreaCalculationPage.tsx` 中：将 `navigate('/budget', { state: { analysis: result } })` 改为 `navigate('/renovation', { state: { analysis: result } })`（全局搜索确认只有一处，约第 551 行）

**Checkpoint**: 路由链路 area-calculation → /renovation → /budget 已打通（/renovation 此时可 404，但路由注册完成）。

---

## Phase 3: User Story 1 — 浏览并勾选装修工程项目（Priority: P1）🎯 MVP

**Goal**: 用户进入 `/renovation` 后看到全屋固定模块和按房间分区的工程项目列表，可逐项勾选；勾选后展开显示单价、面积、小计。

**Independent Test**: 完成分析后进入装修选项页，看到正确数量的模块，勾选某项目后展开详情显示正确的小计（单价 × 面积）。

- [ ] T006 [P] [US1] 创建 `Frontend/src/features/renovation/renovationSelection.css`，定义页面布局（顶部固定模块区、房间模块区、页眉、底部操作栏）样式，风格参考 `Frontend/src/features/budget/budgetQuote.css`
- [ ] T007 [P] [US1] 创建 `Frontend/src/features/renovation/components/ItemRow.tsx`：单工程项目行组件，包含复选框（`checked`/`onChange`）、项目名称；若 `checked=false` 则展开按钮 `disabled`；若 `checked=true` 则展开后显示单价、数量（面积或1）、小计
- [ ] T008 [P] [US1] 创建 `Frontend/src/features/renovation/components/RoomModuleSection.tsx`：单房间工程模块，接收 `RoomRenovationModule` 和 `checkedState`，渲染模块标题（房间名 + 面积）和 `ItemRow` 列表
- [ ] T009 [P] [US1] 创建 `Frontend/src/features/renovation/components/FixedModuleSection.tsx`：全屋固定工程模块（复用 `RoomModuleSection` 同等结构，传入 `roomName=''`，全屋面积）
- [ ] T010 [US1] 创建 `Frontend/src/features/renovation/RenovationSelectionPage.tsx` 主组件：从 `location.state` 读取 `AnalyzeResponse`（缺失时 fallback 到 localStorage `active-budget-analysis`，仍缺失时跳转 `/area-calculation`）；初始化 `checkedItems` 和 `unitPreference` state；调用 `buildRoomModules` 生成模块列表；渲染页眉（标题 + 汇总金额）、`FixedModuleSection × 4`、`RoomModuleSection × N`、底部「生成报价」按钮

**Checkpoint**: 完成分析 → 进入装修选项页 → 看到所有模块 → 勾选项目 → 展开查看正确小计。

---

## Phase 4: User Story 3 — 生成报价明细（Priority: P1）

**Goal**: 用户勾选项目后点击「生成报价」，跳转至预算报价页并显示已选项目的分类明细和总计。

**Independent Test**: 勾选若干项目后点击「生成报价」，`BudgetQuotePage` 显示对应明细（项目名、单价、数量、小计）和正确总计；未勾选任何项目时按钮不可点击。

- [ ] T011 [US3] 在 `RenovationSelectionPage.tsx` 中实现 `buildQuoteItems()` 函数：遍历所有已勾选项目，生成 `RenovationQuoteLineItem[]`（`quantity` = 面积 sqm 或 1；`totalPrice = Math.round(quantity × unitPrice)`）；当 `checkedItems` 中无任何 `true` 时「生成报价」按钮设为 `disabled`；点击后执行 `navigate('/budget', { state: { analysis, renovationItems: buildQuoteItems() } })`
- [ ] T012 [US3] 在 `Frontend/src/features/budget/BudgetQuotePage.tsx` 中扩展为「装修明细模式」：从 `location.state` 读取 `renovationItems?: RenovationQuoteLineItem[]`；若存在且长度 > 0，渲染新的「装修明细」区域（按 `sectionName` 分组，每行显示：项目名、单位、数量、单价、小计；底部显示总计）；原有高中低档模式保持不变（`if (!renovationItems || renovationItems.length === 0)` 走旧逻辑）
- [ ] T013 [US3] 在 `Frontend/src/features/budget/budgetQuote.css` 中新增「装修明细模式」表格样式（分组标题行、明细行、总计行）

**Checkpoint**: 从装修选项页勾选 → 点击「生成报价」→ 预算报价页显示正确分类明细和总计；直接访问 `/budget`（无 `renovationItems`）仍正常显示旧版高中低档报价。

---

## Phase 5: User Story 2 — 价格单位切换（Priority: P2）

**Goal**: 用户可在「元/平方米」和「元/平方尺」之间切换，所有已展开项目的单价和面积显示同步更新，总价不变。

**Independent Test**: 勾选若干项目并展开，切换单位后验证单价 ÷10.7639、面积 ×10.7639、小计数值不变；切换回来数值恢复。

- [ ] T014 [US2] 在 `RenovationSelectionPage.tsx` 页眉区域新增单位切换按钮（`元/平方米` ↔ `元/平方尺`），切换时更新 `unitPreference` state
- [ ] T015 [US2] 在 `ItemRow.tsx` 中接收 `unitPreference` prop，展开详情时根据单位偏好换算显示值：`unitPreference === 'sqft'` 时，展示面积 = `area × 10.7639`（保留2位小数），展示单价 = `unitPrice ÷ 10.7639`（保留2位小数）；小计始终以整数显示（`totalPrice` 不变）
- [ ] T016 [US2] 在 `RenovationSelectionPage.tsx` 页眉的汇总金额区域，按 `unitPreference` 显示正确面积单位标注（「平方米」/「平方尺」）

**Checkpoint**: 切换单位后所有展开项同步更新显示值，小计数值不变。

---

## Phase 6: User Story 4 — 选项持久化保存（Priority: P2）

**Goal**: 勾选状态与 analysis_id 绑定，切换页面再返回后保持；新分析后自动重置。

**Independent Test**: 勾选若干项目 → 切换至其他页面再返回 → 勾选状态完整保留；上传新图纸重新分析后再进入装修选项页 → 选项全部重置。

- [ ] T017 [US4] 在 `RenovationSelectionPage.tsx` 中实现 localStorage 读写逻辑：`useEffect`（mount 时）读取 `renovation-selection-{analysis_id}` 键 → 若命中且 `analysis_id` 匹配则恢复 `checkedItems` + `unitPreference`；若不匹配或未找到则清空旧键并重置状态
- [ ] T018 [US4] 在 `RenovationSelectionPage.tsx` 中实现 debounce 写入：`useEffect` 监听 `checkedItems` 或 `unitPreference` 变化 → debounce 300ms → 写入 `localStorage['renovation-selection-{analysis_id}']`（`PersistedRenovationState` 格式，含 `savedAt: Date.now()`）
- [ ] T019 [US4] 在 `AreaCalculationPage.tsx` 中，当触发新分析（用户选择新文件并成功分析）时，清除旧的 localStorage 持久化键（`localStorage.removeItem(`renovation-selection-${oldAnalysisId}`)` 或在新 analysis_id 时由 T017 的重置逻辑自动覆盖）

**Checkpoint**: 完整持久化生命周期测试通过（参考 quickstart.md 测试场景 A、C、D）。

---

## Phase 7: Polish & 收尾验证

**Purpose**: 边界处理、契约一致性验证、构建验证。

- [ ] T020 [P] 在 `RenovationSelectionPage.tsx` 中处理边界场景：房间面积为0或极小值（< 1 sqm）时在模块标题处显示警告标注；房间类型未识别时不渲染房间专属模块（仅显示全屋固定模块），并在页面中提示「未能识别具体房间类型，请参考全屋工程项目」
- [ ] T021 [P] 在 `renovationData.ts` 中验证所有 `RenovationItem.clientUnitPrice > 0` 且 `id` 全局唯一（开发时运行一次 `console.assert` 验证，生产构建时移除）
- [ ] T022 [P] 在 `Frontend/src/routes/index.tsx` 中为 `/renovation` 路由补充侧边栏导航 label（参考 `localizeShellTitle` 函数，新增 `'Renovation Selection'` case，返回「装修选项」）
- [ ] T023 契约一致性验证：对照 `specs/013-renovation-selection/contracts/renovation-selection.contract.md` 中 Contract 2 的 `RenovationQuoteLineItem` 字段定义，确认 `RenovationSelectionPage.tsx` 中 `buildQuoteItems()` 生成的对象字段与契约完全一致，无多余或缺失字段
- [ ] T024 运行 `npm run lint`（在 `Frontend/` 目录），修复所有 lint 错误（特别注意：新文件的 unused import、prop type 缺失）
- [ ] T025 运行 `npm run build`（在 `Frontend/` 目录），确认构建成功，无 TypeScript 类型错误
- [ ] T026 [P] 按 `specs/013-renovation-selection/quickstart.md` 中的端到端手动测试清单，完成场景 A、B、C、D、E 的验证，记录测试结果

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（Phase 1）**: 无依赖，可立即开始；T002 和 T003 可并行
- **Foundational（Phase 2）**: 依赖 Phase 1 完成 → **阻塞所有用户故事**
- **US1（Phase 3）**: 依赖 Phase 2 完成；T006–T009 可并行，T010 依赖 T006–T009
- **US3（Phase 4）**: 依赖 US1（Phase 3）完成；T011 依赖 T010，T012–T013 可并行
- **US2（Phase 5）**: 依赖 US1（Phase 3）完成；T014–T016 可顺序执行
- **US4（Phase 6）**: 依赖 US1（Phase 3）完成；T017–T019 顺序执行
- **Polish（Phase 7）**: 依赖所有用户故事完成

### User Story Dependencies

- **US1（P1）**: Phase 2 完成后即可开始，无其他故事依赖
- **US3（P1）**: 依赖 US1（需要有可勾选的项目才能测试「生成报价」流程）
- **US2（P2）**: 依赖 US1（需要有展开的 ItemRow 才能验证单位切换效果）
- **US4（P2）**: 依赖 US1（需要有勾选状态才能验证持久化）

### Parallel Opportunities

```bash
# Phase 1 并行执行
T002: 追加类型到 domain.ts
T003: 创建 renovationData.ts
# ↑ 两者同时进行

# Phase 3 (US1) 并行执行
T006: renovationSelection.css
T007: ItemRow.tsx
T008: RoomModuleSection.tsx
T009: FixedModuleSection.tsx
# ↑ 4个组件同时开发，全部完成后再执行 T010 (主页面)

# Phase 4 (US3) 并行执行
T012: BudgetQuotePage 扩展
T013: budgetQuote.css 新增样式
# ↑ T011 完成后两者并行

# Phase 7 (Polish) 并行执行
T020: 边界处理
T021: 数据验证
T022: 路由导航 label
```

---

## Implementation Strategy

### MVP First（仅 US1 + US3）

1. 完成 Phase 1（Setup）
2. 完成 Phase 2（Foundational）→ **必须先完成**
3. 完成 Phase 3（US1）→ 能看到完整选项页、可勾选、可展开查看小计
4. 完成 Phase 4（US3）→ 能跳转至报价页看到明细
5. **停止并验证**：运行 quickstart.md 测试场景 A + E
6. 可在此状态演示/交付 MVP

### Incremental Delivery

1. Setup + Foundational → 路由链路打通
2. US1 → 装修选项页完整可用（MVP）
3. US3 → 报价明细流程完整
4. US2 → 单位切换功能
5. US4 → 持久化功能
6. Polish → 生产就绪

### Single Developer Order（推荐执行顺序）

```
T001 → T002+T003（并行）→ T004 → T005
→ T006+T007+T008+T009（并行）→ T010
→ T011 → T012+T013（并行）
→ T014 → T015 → T016
→ T017 → T018 → T019
→ T020+T021+T022（并行）→ T023 → T024 → T025 → T026
```

---

## Task Count Summary

| 阶段 | 任务数 | 可并行数 |
|---|---|---|
| Phase 1: Setup | 3 | 2 |
| Phase 2: Foundational | 2 | 0 |
| Phase 3: US1（P1）🎯 | 5 | 4 |
| Phase 4: US3（P1） | 3 | 2 |
| Phase 5: US2（P2） | 3 | 0 |
| Phase 6: US4（P2） | 3 | 0 |
| Phase 7: Polish | 7 | 3 |
| **总计** | **26** | **11** |

---

## Notes

- [P] 表示该任务与其他 [P] 任务无文件冲突，可并行执行
- [USn] 标签追踪任务到对应用户故事，确保独立可测试
- `area_ping` → 平方米换算：`area_sqm = area_ping × 3.30579`（见 quickstart.md）
- `BudgetQuotePage` 旧版高中低档逻辑**不得删除**，T012 仅新增 renovationItems 判断分支
- 每完成一个 Phase Checkpoint 后建议提交一次 git commit
