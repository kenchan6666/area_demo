# Tasks: Acceptance Center

**Input**: Design documents from `/specs/006-acceptance-center-workflow/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/

**Tests**: Included. This feature requires measurable validation evidence and contract conformance per spec and constitution.

**Organization**: Tasks are grouped by user story so each story is independently implementable and testable.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize feature module skeleton and shared test scaffolding.

- [ ] T001 Create Acceptance Center feature folder structure in Frontend/src/features/acceptance-center/
- [ ] T002 [P] Add Acceptance Center route shell and lazy entry in Frontend/src/routes/index.tsx
- [ ] T003 [P] Create shared feature type definitions in Frontend/src/features/acceptance-center/types/acceptanceCenter.types.ts
- [ ] T004 [P] Create baseline mock fixture files in Frontend/src/features/acceptance-center/mock/acceptanceCase.fixture.ts
- [ ] T005 [P] Create baseline mock fixture files in Frontend/src/features/acceptance-center/mock/checklist.fixture.ts
- [ ] T006 [P] Create baseline mock fixture files in Frontend/src/features/acceptance-center/mock/defects.fixture.ts
- [ ] T007 [P] Create baseline mock fixture files in Frontend/src/features/acceptance-center/mock/warranty.fixture.ts
- [ ] T008 [P] Create test setup helpers for acceptance-center feature in Frontend/tests/unit/acceptance-center/testUtils.tsx

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build cross-story domain contracts, adapters, store, and guardrails that all user stories depend on.

**CRITICAL**: No user story tasks begin before this phase is complete.

- [ ] T009 Implement contract-aligned service interfaces in Frontend/src/features/acceptance-center/services/interfaces.ts
- [ ] T010 [P] Implement acceptance case mock service adapter in Frontend/src/features/acceptance-center/services/acceptanceMockService.ts
- [ ] T011 [P] Implement defect lifecycle mock service adapter in Frontend/src/features/acceptance-center/services/defectMockService.ts
- [ ] T012 [P] Implement retention/payment mock service adapter in Frontend/src/features/acceptance-center/services/retentionMockService.ts
- [ ] T013 [P] Implement closeout/warranty mock service adapter in Frontend/src/features/acceptance-center/services/closeoutMockService.ts
- [ ] T014 Implement feature state store and selectors in Frontend/src/features/acceptance-center/state/acceptanceCenterStore.ts
- [ ] T015 [P] Implement append-only acceptance event utilities in Frontend/src/features/acceptance-center/state/eventTimeline.ts
- [ ] T016 [P] Implement immutable-after-signoff guard helpers in Frontend/src/features/acceptance-center/state/immutabilityGuards.ts
- [ ] T017 [P] Add contract-shape validation tests for adapters in Frontend/tests/unit/acceptance-center/contracts.spec.ts
- [ ] T018 Add route-level smoke test for Acceptance Center entry in Frontend/tests/integration/acceptance-center/route-entry.spec.tsx

**Checkpoint**: Foundation complete. User stories can proceed.

---

## Phase 3: User Story 1 - Complete Final Inspection (Priority: P1) 🎯 MVP

**Goal**: Enable owners to complete checklist inspection and manage defects with evidence.

**Independent Test**: Create an acceptance case, fill checklist across rooms/trades, create defects with media, and verify summary/state updates.

### Tests for User Story 1

- [ ] T019 [P] [US1] Add unit tests for checklist outcome mapping and summary counters in Frontend/tests/unit/acceptance-center/checklist-summary.spec.ts
- [ ] T020 [P] [US1] Add unit tests for defect creation media-required rule in Frontend/tests/unit/acceptance-center/defect-create.spec.ts
- [ ] T021 [P] [US1] Add integration test for inspection workflow end-to-end in Frontend/tests/integration/acceptance-center/inspection-flow.spec.tsx

### Implementation for User Story 1

- [ ] T022 [P] [US1] Implement Acceptance Dashboard page layout and readiness cards in Frontend/src/features/acceptance-center/AcceptanceDashboardPage.tsx
- [ ] T023 [P] [US1] Implement Inspection page shell and room/trade sections in Frontend/src/features/acceptance-center/InspectionPage.tsx
- [ ] T024 [P] [US1] Implement checklist matrix component with four outcomes in Frontend/src/features/acceptance-center/components/ChecklistMatrix.tsx
- [ ] T025 [P] [US1] Implement defect log table and quick-create trigger in Frontend/src/features/acceptance-center/components/DefectLogTable.tsx
- [ ] T026 [US1] Implement defect creation form with required media upload in Frontend/src/features/acceptance-center/components/DefectCreateForm.tsx
- [ ] T027 [US1] Implement defect detail page with status transitions and contractor response in Frontend/src/features/acceptance-center/DefectDetailPage.tsx
- [ ] T028 [US1] Wire inspection/checklist/defect flows to store and services in Frontend/src/features/acceptance-center/state/acceptanceCenterStore.ts
- [ ] T029 [US1] Implement acceptance status badge and pass/fail summary widgets in Frontend/src/features/acceptance-center/components/AcceptanceReadinessCard.tsx
- [ ] T030 [US1] Add legal reminder copy block for inspection actions in Frontend/src/features/acceptance-center/components/LegalReminderBanner.tsx

**Checkpoint**: US1 independently functional and testable.

---

## Phase 4: User Story 2 - Decide Acceptance and Release Payment (Priority: P2)

**Goal**: Support acceptance decisions, co-signing, and final payment/retention release gating with override approvals.

**Independent Test**: Exercise accepted/accepted_with_defects/rejected decisions and verify payment gating, major-defect blocking, and two-step override approvals.

### Tests for User Story 2

- [ ] T031 [P] [US2] Add unit tests for major-defect acceptance blocking and waiver logic in Frontend/tests/unit/acceptance-center/acceptance-gating.spec.ts
- [ ] T032 [P] [US2] Add unit tests for two-step manual override approval gate in Frontend/tests/unit/acceptance-center/override-approval.spec.ts
- [ ] T033 [P] [US2] Add integration test for decision-to-retention release behavior in Frontend/tests/integration/acceptance-center/payment-retention-flow.spec.tsx

### Implementation for User Story 2

- [ ] T034 [P] [US2] Implement acceptance summary page decision controls in Frontend/src/features/acceptance-center/AcceptanceSummaryPage.tsx
- [ ] T035 [P] [US2] Implement signature timeline and co-sign capture component in Frontend/src/features/acceptance-center/components/SignatureTimeline.tsx
- [ ] T036 [P] [US2] Implement retention release panel with blocked/partial/full states in Frontend/src/features/acceptance-center/components/RetentionReleasePanel.tsx
- [ ] T037 [US2] Implement manual override request/approval interactions in Frontend/src/features/acceptance-center/components/ManualOverridePanel.tsx
- [ ] T038 [US2] Wire acceptance decision and payment-release evaluation actions in Frontend/src/features/acceptance-center/services/retentionMockService.ts
- [ ] T039 [US2] Enforce unresolved-major-defect and waiver gating in Frontend/src/features/acceptance-center/state/acceptanceCenterStore.ts
- [ ] T040 [US2] Add immutable post-signoff decision lock behavior in Frontend/src/features/acceptance-center/state/immutabilityGuards.ts

**Checkpoint**: US2 independently functional and testable.

---

## Phase 5: User Story 3 - Preserve Closeout Evidence and Warranty Handover (Priority: P3)

**Goal**: Generate closeout evidence package and manage warranty handover with reminders and traceability.

**Independent Test**: Generate/export closeout package from completed case and validate warranty reminder and claim trace linkage behavior.

### Tests for User Story 3

- [ ] T041 [P] [US3] Add unit tests for closeout package completeness rules in Frontend/tests/unit/acceptance-center/closeout-package.spec.ts
- [ ] T042 [P] [US3] Add unit tests for warranty reminder scheduling and validation in Frontend/tests/unit/acceptance-center/warranty-reminders.spec.ts
- [ ] T043 [P] [US3] Add integration test for closeout export and warranty handover flow in Frontend/tests/integration/acceptance-center/closeout-warranty-flow.spec.tsx

### Implementation for User Story 3

- [ ] T044 [P] [US3] Implement closeout package summary component and generation action in Frontend/src/features/acceptance-center/components/CloseoutPackagePanel.tsx
- [ ] T045 [P] [US3] Implement export actions for pdf and project archive in Frontend/src/features/acceptance-center/components/CloseoutExportActions.tsx
- [ ] T046 [P] [US3] Implement warranty countdown card and handover form in Frontend/src/features/acceptance-center/components/WarrantyCountdownCard.tsx
- [ ] T047 [US3] Implement warranty handover and reminder service calls in Frontend/src/features/acceptance-center/services/closeoutMockService.ts
- [ ] T048 [US3] Implement claim traceability linkage view model in Frontend/src/features/acceptance-center/state/acceptanceCenterStore.ts
- [ ] T049 [US3] Add acceptance summary evidence export trigger and status UI in Frontend/src/features/acceptance-center/AcceptanceSummaryPage.tsx

**Checkpoint**: US3 independently functional and testable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final hardening across stories and measurable outcome validation.

- [ ] T050 [P] Add performance test for dashboard render and interaction budgets in Frontend/tests/performance/acceptance-center/perf-budget.spec.ts
- [ ] T051 [P] Add integration test for immutable history after final signoff in Frontend/tests/integration/acceptance-center/immutability-history.spec.tsx
- [ ] T052 [P] Add legal/risk reminder copy consistency checks in Frontend/tests/unit/acceptance-center/legal-reminders.spec.ts
- [ ] T053 [P] Update Acceptance Center feature documentation in Frontend/README.md
- [ ] T054 Record measurable success-criteria validation evidence in specs/006-acceptance-center-workflow/checklists/requirements.md
- [ ] T055 Run frontend validation command set documented in specs/006-acceptance-center-workflow/quickstart.md

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1): No dependencies, starts immediately.
- Foundational (Phase 2): Depends on Setup; blocks all user stories.
- User Stories (Phases 3-5): Depend on Foundational completion.
- Polish (Phase 6): Depends on desired user stories being complete.

### User Story Dependencies

- US1 (P1): Starts after Phase 2; no dependency on US2/US3.
- US2 (P2): Starts after Phase 2; depends on shared entities from Phase 2 and can run after US1 MVP validation.
- US3 (P3): Starts after Phase 2; depends on acceptance/defect data model readiness and is best sequenced after US2 decision flow.

### Within Each User Story

- Tests first (write and fail).
- UI models/components before page orchestration.
- Service/store wiring after component contracts stabilize.
- Integration validation before checkpoint sign-off.

---

## Parallel Execution Examples

### User Story 1

```bash
T019, T020, T021 can run in parallel.
T022, T023, T024, T025 can run in parallel.
```

### User Story 2

```bash
T031, T032, T033 can run in parallel.
T034, T035, T036 can run in parallel.
```

### User Story 3

```bash
T041, T042, T043 can run in parallel.
T044, T045, T046 can run in parallel.
```

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Complete US1 tasks (Phase 3).
3. Validate US1 independently via tests and manual inspection flow.
4. Demo MVP before moving to US2.

### Incremental Delivery

1. Foundation ready (Phases 1-2).
2. Deliver US1 and validate.
3. Deliver US2 and validate financial/acceptance control behavior.
4. Deliver US3 and validate closeout/warranty outcomes.
5. Execute Phase 6 quality and evidence tasks.

### Parallel Team Strategy

1. Team aligns on Phases 1-2 together.
2. After Phase 2:
   - Engineer A: US1 inspection/checklist/defects
   - Engineer B: US2 decisions/payment/retention
   - Engineer C: US3 closeout/warranty/export
3. Merge at phase checkpoints with integration tests.
