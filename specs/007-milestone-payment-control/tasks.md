# Tasks: Milestone Payment Control

**Input**: Design documents from `/specs/007-milestone-payment-control/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/frontend-mock-contracts.md, quickstart.md

**Tests**: Included. This feature has measurable success criteria, contract-conformance requirements, and constitution-mandated validation evidence.

**Organization**: Tasks are grouped by user story to support independent implementation and testing.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish feature scaffolding and baseline test locations.

- [X] T001 Create payments feature folder scaffolds in Frontend/src/features/payments/
- [X] T002 Create feature page stubs in Frontend/src/features/payments/PaymentsPage.tsx
- [X] T003 [P] Create shared constants and message scaffold in Frontend/src/features/payments/constants.ts
- [X] T004 [P] Create domain type scaffold in Frontend/src/features/payments/types/payments.types.ts
- [X] T005 [P] Create mock fixture scaffolds in Frontend/src/features/payments/mock/paymentPlan.fixture.ts
- [X] T006 [P] Create payment test folder scaffolds in Frontend/tests/unit/payments/

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared contracts, state, and core services that all stories depend on.

**CRITICAL**: No user story implementation starts before this phase is complete.

- [X] T007 Implement full entity and enum types from data-model in Frontend/src/features/payments/types/payments.types.ts
- [X] T008 [P] Implement contract interface map from contracts doc in Frontend/src/features/payments/services/contracts.ts
- [X] T009 [P] Implement feature-local payments store with derived selectors in Frontend/src/features/payments/state/paymentsStore.ts
- [X] T010 Implement project payment workspace loader and plan upsert APIs in Frontend/src/features/payments/services/paymentMockService.ts
- [X] T011 [P] Implement gateway execution core with idempotency replay window in Frontend/src/features/payments/services/gatewayMockService.ts
- [X] T012 [P] Implement append-only audit writer and immutable guards in Frontend/src/features/payments/services/auditTrail.ts
- [X] T013 [P] Implement error code registry with required contract codes in Frontend/src/features/payments/services/errorCodes.ts
- [X] T014 [P] Implement recurring/installment sequence primitives in Frontend/src/features/payments/services/gatewayMockService.ts
- [X] T015 [P] Implement risk level and reason-code classifier in Frontend/src/features/payments/services/riskModel.ts
- [X] T016 [P] Implement retention metadata calculator for 7-year policy in Frontend/src/features/payments/services/retentionPolicy.ts
- [X] T017 Integrate payments routes in Frontend/src/routes/index.tsx
- [X] T018 Implement contract-shape integration tests for foundational interfaces in Frontend/tests/integration/payments/paymentContracts.test.ts
- [X] T019 Implement foundational idempotency and audit immutability unit tests in Frontend/tests/unit/payments/paymentFoundations.test.ts
- [X] T020 Implement policy-boundary unit tests for upfront cap and retention ranges in Frontend/tests/unit/payments/paymentPolicyBoundaries.test.ts

**Checkpoint**: Foundation complete and story phases can begin.

---

## Phase 3: User Story 1 - Controlled Milestone Releases (Priority: P1) MVP

**Goal**: Enforce acceptance-gated release, explicit homeowner approval, and dual-admin override controls.

**Independent Test**: Request release on non-accepted stage and verify block; approve accepted milestone and verify pending state; verify override succeeds only after two distinct admin confirmations.

### Tests for User Story 1

- [X] T021 [P] [US1] Add release eligibility rule tests for acceptance and defect blockers in Frontend/tests/unit/payments/releaseRules.test.ts
- [X] T022 [P] [US1] Add homeowner approval and dual-admin override integration tests in Frontend/tests/integration/payments/releaseWorkflow.test.ts
- [X] T023 [P] [US1] Add risk indicator threshold and reason-code tests in Frontend/tests/unit/payments/riskIndicators.test.ts

### Implementation for User Story 1

- [X] T024 [P] [US1] Implement milestone plan configuration page in Frontend/src/features/payments/MilestonePlanPage.tsx
- [X] T025 [P] [US1] Implement milestone schedule table and policy warning slots in Frontend/src/features/payments/components/MilestoneScheduleTable.tsx
- [X] T026 [P] [US1] Implement release approval panel with block reasons in Frontend/src/features/payments/components/ReleaseApprovalPanel.tsx
- [X] T027 [US1] Implement contractor release request and homeowner approval actions in Frontend/src/features/payments/services/paymentMockService.ts
- [X] T028 [US1] Implement override request and dual-admin confirmation actions in Frontend/src/features/payments/services/disputeMockService.ts
- [X] T029 [US1] Implement legal and high-risk reminder copy in Frontend/src/features/payments/constants.ts
- [X] T030 [US1] Bind risk level and reason-code selectors in Frontend/src/features/payments/state/paymentsStore.ts
- [X] T031 [US1] Compose MVP workflow shell with release gating interactions in Frontend/src/features/payments/PaymentsPage.tsx
- [X] T032 [US1] Add milestone amount confirmation and policy validation logic in Frontend/src/features/payments/services/paymentMockService.ts

**Checkpoint**: US1 delivers a complete milestone release safety workflow.

---

## Phase 4: User Story 2 - Multi-Method Payment Execution (Priority: P2)

**Goal**: Execute eligible milestone payments across supported methods, including recurring/installment sequences.

**Independent Test**: Execute payments via card/FPS/e-wallet/bank transfer with proof, then run recurring/installment flow and verify per-installment outcomes and follow-up prompts.

### Tests for User Story 2

- [X] T033 [P] [US2] Add payment-method validation tests including bank-transfer proof requirements in Frontend/tests/unit/payments/paymentMethods.test.ts
- [X] T034 [P] [US2] Add recurring/installment sequence and replay tests in Frontend/tests/unit/payments/recurringPayments.test.ts
- [X] T035 [P] [US2] Add multi-method execution integration tests in Frontend/tests/integration/payments/paymentExecution.test.ts

### Implementation for User Story 2

- [X] T036 [P] [US2] Implement payment method drawer UI in Frontend/src/features/payments/components/PaymentMethodDrawer.tsx
- [X] T037 [P] [US2] Extend attempts fixture data with recurring/installment outcomes in Frontend/src/features/payments/mock/attempts.fixture.ts
- [X] T038 [US2] Implement method-specific gateway transitions and lifecycle states in Frontend/src/features/payments/services/gatewayMockService.ts
- [X] T039 [US2] Implement recurring/installment execution contract method in Frontend/src/features/payments/services/gatewayMockService.ts
- [X] T040 [US2] Implement payment orchestration with retry/manual follow-up prompts in Frontend/src/features/payments/services/paymentMockService.ts
- [X] T041 [US2] Implement payment attempt history list and filters in Frontend/src/features/payments/PaymentHistoryPage.tsx
- [X] T042 [US2] Integrate method execution actions in Frontend/src/features/payments/PaymentsPage.tsx
- [X] T043 [US2] Add e-wallet eligibility and display mapping in Frontend/src/features/payments/services/contracts.ts

**Checkpoint**: US2 independently validates all required payment execution pathways.

---

## Phase 5: User Story 3 - Refund and Dispute Resolution (Priority: P3)

**Goal**: Support dispute lifecycle, release hold, escalation, and full/partial refund handling.

**Independent Test**: Open dispute on a paid milestone, verify release hold, attach bilateral evidence, resolve dispute, and process partial/full refund with complete status trace.

### Tests for User Story 3

- [X] T044 [P] [US3] Add dispute hold and refund guardrail unit tests in Frontend/tests/unit/payments/disputeRefundRules.test.ts
- [X] T045 [P] [US3] Add 14-day escalation timer unit tests in Frontend/tests/unit/payments/disputeEscalation.test.ts
- [X] T046 [P] [US3] Add dispute-to-refund integration tests in Frontend/tests/integration/payments/disputeRefundFlow.test.ts

### Implementation for User Story 3

- [X] T047 [P] [US3] Implement disputes page in Frontend/src/features/payments/DisputesPage.tsx
- [X] T048 [P] [US3] Implement dispute timeline component for bilateral evidence events in Frontend/src/features/payments/components/DisputeTimeline.tsx
- [X] T049 [US3] Implement dispute open/respond/resolve/escalate actions in Frontend/src/features/payments/services/disputeMockService.ts
- [X] T050 [US3] Implement refund request/decision/process actions in Frontend/src/features/payments/services/refundMockService.ts
- [X] T051 [US3] Enforce dispute hold on release eligibility checks in Frontend/src/features/payments/services/paymentMockService.ts
- [X] T052 [US3] Persist dispute-related evidence append-only entries in Frontend/src/features/payments/services/auditTrail.ts
- [X] T053 [US3] Wire dispute and refund actions into payments workspace state in Frontend/src/features/payments/state/paymentsStore.ts

**Checkpoint**: US3 independently validates dispute and refund governance rules.

---

## Phase 6: User Story 4 - Audit and Export for Evidence (Priority: P3)

**Goal**: Provide immutable payment evidence timeline, retention metadata, and exportable evidence packs.

**Independent Test**: Generate payment events, verify append-only timeline and retention metadata, then export a complete evidence pack for the project.

### Tests for User Story 4

- [X] T054 [P] [US4] Add append-only audit timeline tests in Frontend/tests/unit/payments/auditTimeline.test.ts
- [X] T055 [P] [US4] Add 7-year retention policy metadata tests in Frontend/tests/unit/payments/retentionPolicy.test.ts
- [X] T056 [P] [US4] Add evidence export completeness integration tests in Frontend/tests/integration/payments/evidenceExport.test.ts

### Implementation for User Story 4

- [X] T057 [P] [US4] Implement immutable payment history state and table wiring in Frontend/src/features/payments/PaymentHistoryPage.tsx
- [X] T058 [P] [US4] Implement evidence export panel UI and status feedback in Frontend/src/features/payments/components/EvidenceExportPanel.tsx
- [X] T059 [P] [US4] Implement payment timeline table with actor, transaction, and retention columns in Frontend/src/features/payments/components/PaymentTimelineTable.tsx
- [X] T060 [US4] Implement evidence timeline and export services in Frontend/src/features/payments/services/exportMockService.ts
- [X] T061 [US4] Apply retention metadata assignment across payment, dispute, and refund records in Frontend/src/features/payments/services/retentionPolicy.ts
- [X] T062 [US4] Add export format handling for csv/pdf/project_archive in Frontend/src/features/payments/services/exportMockService.ts
- [X] T063 [US4] Integrate evidence timeline and export actions in Frontend/src/features/payments/PaymentsPage.tsx

**Checkpoint**: US4 independently validates audit and evidence export compliance.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final consistency, measurable validation evidence, and release-readiness checks.

- [X] T064 [P] Align localization-safe legal warnings and labels in Frontend/src/features/payments/constants.ts
- [X] T065 [P] Add workflow performance validation tests for render and interaction budgets in Frontend/tests/performance/payments/paymentsWorkflow.performance.test.ts
- [X] T066 Implement contract-doc versus implementation parity verification checklist in specs/007-milestone-payment-control/checklists/contract-parity.md
- [X] T067 Implement SC-005 first-attempt completion measurement test protocol in Frontend/tests/integration/payments/firstAttemptCompletion.test.ts
- [X] T068 Capture measurable validation evidence for SC-001 to SC-009 in specs/007-milestone-payment-control/checklists/validation-evidence.md
- [X] T069 Run and document full Frontend validation gate outputs in specs/007-milestone-payment-control/checklists/validation-evidence.md
- [X] T070 Update execution verification and operator runbook notes in specs/007-milestone-payment-control/quickstart.md

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 Setup: no dependencies.
- Phase 2 Foundational: depends on Phase 1 and blocks all user stories.
- Phase 3 to Phase 6 User Stories: each depends on Phase 2 completion.
- Phase 7 Polish: depends on completion of all selected story phases.

### User Story Dependencies

- US1 (P1): starts after Foundational and is the MVP slice.
- US2 (P2): starts after Foundational and is independently testable using seeded eligible milestones.
- US3 (P3): starts after Foundational and is independently testable with seeded paid-attempt fixtures.
- US4 (P3): starts after Foundational and consumes event streams generated by story flows.

### Within Each User Story

- Implement tests before or alongside implementation tasks for rapid feedback.
- Parallel tasks marked [P] target different files with no direct dependency.
- Service and state behavior tasks should complete before page-level orchestration.
- Story phase is complete only when independent test criteria are met.

### Parallel Opportunities

- Setup: T003 to T006 in parallel.
- Foundational: T008, T009, T011 to T016 in parallel groups.
- US1: T021 to T026 in parallel groups.
- US2: T033 to T037 in parallel groups.
- US3: T044 to T048 in parallel groups.
- US4: T054 to T059 in parallel groups.
- Polish: T064 and T065 in parallel.

---

## Parallel Example: User Story 1

```bash
Task T021: Add release eligibility tests
Task T022: Add approval and override integration tests
Task T024: Implement milestone plan page
Task T025: Implement milestone schedule table
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete US1 tests and implementation.
3. Validate US1 independently using release block/approve/override scenarios.
4. Demo milestone release safety workflow.

### Incremental Delivery

1. Complete shared Setup + Foundational once.
2. Deliver US1 and validate independently.
3. Deliver US2 and validate independently.
4. Deliver US3 and validate independently.
5. Deliver US4 and validate independently.
6. Complete Polish with measurable evidence capture.

### Parallel Team Strategy

1. Team completes Setup + Foundational together.
2. Then split delivery by story:
   - Engineer A: US1
   - Engineer B: US2
   - Engineer C: US3
   - Engineer D: US4 and Polish evidence tasks

---

## Notes

- All tasks follow the required checklist format: checkbox, Task ID, optional [P], optional [USx], and explicit file path.
- [P] marks tasks that can be executed concurrently.
- [USx] labels provide end-to-end story traceability.
- Each user story phase contains explicit independent validation criteria.
