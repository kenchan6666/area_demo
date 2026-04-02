# Tasks: 香港家居裝修工程進度表（前端 Mock Data）

**Input**: Design documents from `/specs/005-hk-renovation-gantt/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Include related unit/integration/contract validation tasks because the constitution requires validation evidence and the feature depends on a mock contract.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 建立 progress feature 的前端 mock 開發骨架與型別基線

- [X] T001 Create progress feature directory structure in Frontend/src/features/progress/
- [X] T002 Create timeline domain types in Frontend/src/features/progress/types/timeline.ts
- [X] T003 [P] Create fixed 15-item template constants in Frontend/src/features/progress/constants/workItems.ts
- [X] T004 [P] Create date and locale display helpers in Frontend/src/features/progress/utils/dateFormatters.ts
- [X] T005 [P] Create progress feature test folders in Frontend/tests/unit/progress/ and Frontend/tests/integration/progress/

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 完成所有 user story 共用的核心排程、契約與資料流基礎

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 Create calendar mode model and guards in Frontend/src/features/progress/types/calendarMode.ts
- [X] T007 Implement dependency and conflict rule engine in Frontend/src/features/progress/services/scheduleRules.ts
- [X] T008 Implement 45-day grid generator with holiday handling in Frontend/src/features/progress/services/gridGenerator.ts
- [X] T009 Implement timeline generation orchestrator for mock contract in Frontend/src/features/progress/services/mockTimelineGenerator.ts
- [X] T010 [P] Implement progress feature state hook in Frontend/src/features/progress/hooks/useProgressTrackingState.ts
- [X] T011 [P] Implement mock API adapter matching contracts in Frontend/src/features/progress/services/mockProgressService.ts
- [X] T012 Wire progress route entry in Frontend/src/routes/index.tsx
- [X] T013 [P] Add unit tests for calendar modes and holiday handling in Frontend/tests/unit/progress/calendarMode.test.ts
- [X] T014 [P] Add unit tests for dependency/conflict rules in Frontend/tests/unit/progress/scheduleRules.test.ts
- [X] T015 [P] Add unit tests for grid generation and 45-day bounds in Frontend/tests/unit/progress/gridGenerator.test.ts
- [X] T016 [P] Add contract-shape validation tests for the mock service in Frontend/tests/unit/progress/mockProgressService.test.ts

**Checkpoint**: Foundation complete - user stories can now be implemented independently

---

## Phase 3: User Story 1 - 生成標準工程進度表 (Priority: P1) 🎯 MVP

**Goal**: 讓使用者可輸入起始日期與專案條件，生成 45 天、15 固定工序的甘特圖

**Independent Test**: 開啟進度頁後，能看到標題、45 日欄位、15 工序列與「■/留白」日進度標示，並能輸出可供時間軸模組使用的 payload

- [X] T017 [P] [US1] Add integration test for timeline generation page flow in Frontend/tests/integration/progress/timelineGenerationFlow.test.tsx
- [X] T018 [P] [US1] Add unit tests for fixed-row and N/A row rendering in Frontend/tests/unit/progress/ganttRows.test.tsx
- [X] T019 [US1] Implement timeline generator input panel in Frontend/src/features/progress/components/TimelineGeneratorForm.tsx
- [X] T020 [P] [US1] Implement gantt chart header with day 1-45 columns in Frontend/src/features/progress/components/GanttHeader.tsx
- [X] T021 [P] [US1] Implement work item rows rendering with fixed 15 rows in Frontend/src/features/progress/components/GanttRows.tsx
- [X] T022 [US1] Implement N/A row presentation logic in Frontend/src/features/progress/components/WorkItemRow.tsx
- [X] T023 [US1] Implement day-cell marker rendering (`■` or blank) in Frontend/src/features/progress/components/DayProgressCell.tsx
- [X] T024 [US1] Add import-ready timeline payload preview in Frontend/src/features/progress/components/TimelinePayloadPanel.tsx
- [X] T025 [US1] Integrate US1 flow in Frontend/src/features/progress/ProgressTrackingPage.tsx

**Checkpoint**: User Story 1 is independently functional and demo-ready

---

## Phase 4: User Story 2 - 追蹤與驗收對齊 (Priority: P2)

**Goal**: 提供每日打卡、里程碑驗收與混合付款視圖，並與工序時程對齊

**Independent Test**: 任一工序可提交有效打卡，並在驗收與付款面板看到對應里程碑狀態與付款連結

- [X] T026 [P] [US2] Add unit tests for check-in field validation in Frontend/tests/unit/progress/checkInValidator.test.ts
- [X] T027 [P] [US2] Add integration test for check-in and milestone linkage in Frontend/tests/integration/progress/checkInAcceptanceFlow.test.tsx
- [X] T028 [P] [US2] Implement check-in form with required fields in Frontend/src/features/progress/components/CheckInForm.tsx
- [X] T029 [US2] Implement check-in validation rules in Frontend/src/features/progress/services/checkInValidator.ts
- [X] T030 [P] [US2] Implement check-in timeline history panel in Frontend/src/features/progress/components/CheckInHistoryPanel.tsx
- [X] T031 [P] [US2] Implement acceptance milestone panel in Frontend/src/features/progress/components/AcceptanceMilestonePanel.tsx
- [X] T032 [P] [US2] Implement hybrid payment summary panel in Frontend/src/features/progress/components/PaymentPlanPanel.tsx
- [X] T033 [US2] Bind check-in, acceptance, and payment state in Frontend/src/features/progress/hooks/useProgressTrackingState.ts
- [X] T034 [US2] Integrate US2 UI sections in Frontend/src/features/progress/ProgressTrackingPage.tsx

**Checkpoint**: User Story 2 is independently functional with check-in and payment linkage

---

## Phase 5: User Story 3 - 逾期預警與變更治理 (Priority: P3)

**Goal**: 提供雙軌停滯預警與延誤報備審批視圖

**Independent Test**: 模擬超期與無打卡條件時可自動出現預警，且可提交延誤報備並更新狀態

- [X] T035 [P] [US3] Add unit tests for overdue and no-checkin alert evaluation in Frontend/tests/unit/progress/alertEvaluator.test.ts
- [X] T036 [P] [US3] Add integration test for alert and delay governance flow in Frontend/tests/integration/progress/alertDelayFlow.test.tsx
- [X] T037 [P] [US3] Implement overdue and no-checkin alert evaluator in Frontend/src/features/progress/services/alertEvaluator.ts
- [X] T038 [P] [US3] Implement alert list and severity UI in Frontend/src/features/progress/components/AlertPanel.tsx
- [X] T039 [P] [US3] Implement delay report and approval form in Frontend/src/features/progress/components/DelayReportForm.tsx
- [X] T040 [US3] Implement delay event state transitions in Frontend/src/features/progress/services/delayWorkflow.ts
- [X] T041 [US3] Integrate US3 alert and delay governance flow in Frontend/src/features/progress/ProgressTrackingPage.tsx

**Checkpoint**: User Story 3 is independently functional with both alert rules active

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: 強化跨故事一致性、可讀性、契約驗證與交付文檔

- [X] T042 [P] Improve mobile readability and sticky columns in Frontend/src/features/progress/ProgressTrackingPage.tsx
- [X] T043 [P] Add construction log instruction section in Frontend/src/features/progress/components/ConstructionLogInstructions.tsx
- [X] T044 [P] Add mock fixtures for critical scenarios in Frontend/src/features/progress/services/mockFixtures.ts
- [X] T045 Add responsive readability integration coverage in Frontend/tests/integration/progress/responsiveReadability.test.tsx
- [X] T046 Update progress feature documentation in specs/005-hk-renovation-gantt/quickstart.md
- [X] T047 Validate generated mock payload against specs/005-hk-renovation-gantt/contracts/progress-timeline-mock-contract.md and record results in specs/005-hk-renovation-gantt/checklists/requirements.md
- [X] T048 Measure and record SC-001 and SC-002 validation evidence for timeline generation speed and scheduling-rule compliance in specs/005-hk-renovation-gantt/checklists/requirements.md
- [X] T049 Measure and record SC-003 to SC-005 validation evidence for milestone lookup, alert triggering, and mobile/desktop readability in specs/005-hk-renovation-gantt/checklists/requirements.md
- [X] T050 Run frontend validation commands and record outcomes in specs/005-hk-renovation-gantt/checklists/requirements.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies
- **Phase 2 (Foundational)**: Depends on Phase 1; blocks all user stories
- **Phase 3 (US1)**: Depends on Phase 2
- **Phase 4 (US2)**: Depends on Phase 2; can run in parallel with US1 after shared state exists
- **Phase 5 (US3)**: Depends on Phase 2; can run in parallel with US2 after shared state exists
- **Phase 6 (Polish)**: Depends on completion of all selected user stories

### User Story Dependencies

- **US1 (P1)**: Independent after foundational phase
- **US2 (P2)**: Independent after foundational phase; reuses generated work-item and timeline state
- **US3 (P3)**: Independent after foundational phase; reuses check-in and schedule state

### Within Each User Story

- Tests and validation tasks should be created before final integration tasks
- Data/service logic before page integration
- Panel/component implementation before final page wiring
- Story checkpoint validation before moving to next priority

## Parallel Opportunities

- Phase 1 parallel: T003, T004, T005
- Phase 2 parallel: T010, T011, T013, T014, T015, T016
- US1 parallel: T017, T018, T020, T021
- US2 parallel: T026, T027, T028, T030, T031, T032
- US3 parallel: T035, T036, T037, T038, T039
- Polish parallel: T042, T043, T044

## Parallel Example: User Story 1

```bash
# Parallel tests and rendering blocks
Task: T017 Frontend/tests/integration/progress/timelineGenerationFlow.test.tsx
Task: T018 Frontend/tests/unit/progress/ganttRows.test.tsx
Task: T020 Frontend/src/features/progress/components/GanttHeader.tsx
Task: T021 Frontend/src/features/progress/components/GanttRows.tsx
```

## Parallel Example: User Story 2

```bash
# Parallel validation and panels
Task: T026 Frontend/tests/unit/progress/checkInValidator.test.ts
Task: T028 Frontend/src/features/progress/components/CheckInForm.tsx
Task: T031 Frontend/src/features/progress/components/AcceptanceMilestonePanel.tsx
Task: T032 Frontend/src/features/progress/components/PaymentPlanPanel.tsx
```

## Parallel Example: User Story 3

```bash
# Parallel alert path
Task: T035 Frontend/tests/unit/progress/alertEvaluator.test.ts
Task: T037 Frontend/src/features/progress/services/alertEvaluator.ts
Task: T038 Frontend/src/features/progress/components/AlertPanel.tsx
Task: T039 Frontend/src/features/progress/components/DelayReportForm.tsx
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2
2. Complete Phase 3 (US1)
3. Validate generated gantt timeline behavior and payload preview
4. Demo MVP before expanding to tracking and alert governance

### Incremental Delivery

1. Foundation complete
2. Deliver US1 (timeline generation)
3. Deliver US2 (check-in + acceptance + payment)
4. Deliver US3 (alerts + delay governance)
5. Finish polish for responsive, contract validation, and evidence recording

### Parallel Team Strategy

1. Developer A: timeline rendering path (US1)
2. Developer B: check-in and milestones path (US2)
3. Developer C: alert and delay workflow path (US3)
4. Shared closeout: T047-T050 for contract and success-criteria evidence

## Notes

- [P] tasks are file-independent and safe for parallel execution
- Every task includes an explicit file path for direct implementation
- User stories remain independently testable per phase checkpoints
- Mock contract compatibility must be preserved throughout implementation
- Validation evidence tasks are required by the current constitution and are intentionally included in the final phase
