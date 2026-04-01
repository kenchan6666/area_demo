# Tasks: Contract Management Page

**Input**: Design documents from `/specs/004-contract-management-page/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Included because the specification and implementation plan require contract, unit, and integration validation.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare feature module scaffolding and route entry points.

- [ ] T001 Create contract-management feature folder structure in Frontend/src/features/contract-management/
- [ ] T002 [P] Create page shell component in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [ ] T003 [P] Create baseline contract workspace fixtures in Frontend/src/features/contract-management/mock/contractWorkspace.fixture.ts
- [ ] T004 [P] Create baseline dispute evidence fixtures in Frontend/src/features/contract-management/mock/disputeEvidence.fixture.ts
- [ ] T005 [P] Add route constant definitions for contract management in Frontend/src/features/contract-management/constants.ts
- [ ] T006 Wire contracts route to page shell in Frontend/src/routes/index.tsx

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared domain contracts, adapter boundaries, policy utilities, and state used by all stories.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T007 Define frontend domain types aligned to data model entities in Frontend/src/features/contract-management/types.ts
- [ ] T008 Define stable service adapter interfaces from contracts document in Frontend/src/features/contract-management/services/contractServiceAdapter.ts
- [ ] T009 [P] Implement contract workspace mock service (load/save/sign) in Frontend/src/features/contract-management/services/contractMockService.ts
- [ ] T010 [P] Implement risk scan mock service in Frontend/src/features/contract-management/services/riskMockService.ts
- [ ] T011 [P] Implement evidence mock service in Frontend/src/features/contract-management/services/evidenceMockService.ts
- [ ] T012 Implement shared store/actions for workspace, risks, reminders, and evidence in Frontend/src/features/contract-management/state/contractManagementStore.ts
- [ ] T013 [P] Implement permission policy helper for view/edit/delete evidence rules in Frontend/src/features/contract-management/services/permissionPolicy.ts
- [ ] T014 [P] Implement audit event utility with 7-year retention metadata in Frontend/src/features/contract-management/services/auditTrail.ts
- [ ] T015 Create always-visible legal disclaimer component in Frontend/src/features/contract-management/components/LegalDisclaimer.tsx

**Checkpoint**: Foundation complete; user stories can be implemented.

---

## Phase 3: User Story 1 - Create and Sign a Compliant Contract (Priority: P1) 🎯 MVP

**Goal**: Enable contract drafting, mandatory-clause validation, payment-risk acknowledgment, and dual-signature activation.

**Independent Test**: Open `/contracts`, complete mandatory fields, verify missing clauses block signing, verify >60% payment requires acknowledgment reason, and verify contract only becomes active after owner+contractor signatures.

### Tests for User Story 1

- [ ] T016 [P] [US1] Create unit tests for required clause validation and signature-state guards in Frontend/tests/unit/contract-management/requiredClauseValidator.test.ts
- [ ] T017 [P] [US1] Create integration test for draft save and signing gate flow in Frontend/tests/integration/contract-management/contract-signing-flow.test.ts
- [ ] T018 [P] [US1] Create contract tests for saveContractDraft/acknowledgePaymentRisk/signContract schemas in Frontend/tests/integration/contract-management/contracts/signing.contract.test.ts

### Implementation for User Story 1

- [ ] T019 [P] [US1] Implement contract draft form sections (scope, timeline, payment, warranty, insurance, dispute path) in Frontend/src/features/contract-management/components/ContractDraftForm.tsx
- [ ] T020 [P] [US1] Implement material specification section (brand/model/grade/spec) in Frontend/src/features/contract-management/components/MaterialSpecSection.tsx
- [ ] T021 [P] [US1] Implement signature status card for owner/contractor progress in Frontend/src/features/contract-management/components/SignatureStatusCard.tsx
- [ ] T022 [US1] Implement required-clause validator logic in Frontend/src/features/contract-management/services/requiredClauseValidator.ts
- [ ] T023 [US1] Implement payment risk acknowledgment modal and reason capture in Frontend/src/features/contract-management/components/PaymentRiskAckModal.tsx
- [ ] T024 [US1] Integrate draft save + validation error handling in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [ ] T025 [US1] Integrate sign gating (required clauses + payment ack) in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [ ] T026 [US1] Enforce dual-signature activation transition in Frontend/src/features/contract-management/services/contractMockService.ts
- [ ] T027 [US1] Emit audit events for draft/sign/ack actions in Frontend/src/features/contract-management/state/contractManagementStore.ts

**Checkpoint**: US1 is independently functional and testable.

---

## Phase 4: User Story 2 - Detect Contract and Quote Risks Before Commitment (Priority: P2)

**Goal**: Provide deterministic clause and quote risk findings with plain-language fixes.

**Independent Test**: Submit a draft with missing/ambiguous clauses and abnormal quote items, run scan, and verify green/yellow/red outputs with actionable suggestions.

### Tests for User Story 2

- [ ] T028 [P] [US2] Create unit tests for deterministic risk mapping in Frontend/tests/unit/contract-management/riskMapping.test.ts
- [ ] T029 [P] [US2] Create integration test for clause and quote risk scan rendering in Frontend/tests/integration/contract-management/risk-scan-flow.test.ts
- [ ] T030 [P] [US2] Create contract tests for scanContractRisks response schema in Frontend/tests/integration/contract-management/contracts/risk-scan.contract.test.ts

### Implementation for User Story 2

- [ ] T031 [P] [US2] Implement risk findings panel for clause and quote findings in Frontend/src/features/contract-management/components/RiskFindingsPanel.tsx
- [ ] T032 [P] [US2] Implement risk summary bar counters (green/yellow/red) in Frontend/src/features/contract-management/components/RiskSummaryBar.tsx
- [ ] T033 [US2] Implement scan trigger with loading/error states in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [ ] T034 [US2] Implement risk mapping utility for consistent severity derivation in Frontend/src/features/contract-management/services/riskMapping.ts
- [ ] T035 [US2] Implement clause issue list with plain-language explanation/suggestion in Frontend/src/features/contract-management/components/ClauseIssueList.tsx
- [ ] T036 [US2] Implement quote variance and missing-work list in Frontend/src/features/contract-management/components/QuoteVarianceList.tsx
- [ ] T037 [US2] Implement variation/change-order (後加/後減) tracking panel in Frontend/src/features/contract-management/components/VariationOrderPanel.tsx
- [ ] T038 [US2] Persist variation records with audit linkage in Frontend/src/features/contract-management/services/contractMockService.ts

**Checkpoint**: US2 risk detection is independently functional and testable.

---

## Phase 5: User Story 3 - Manage In-Progress Legal and Quality Risks (Priority: P3)

**Goal**: Provide progress/legal reminders, structure alerts, and dispute evidence workflow with permissions.

**Independent Test**: Simulate delay/payment/quality/structure triggers, verify reminder threshold behavior, verify evidence permissions, and generate evidence package summary.

### Tests for User Story 3

- [ ] T039 [P] [US3] Create unit tests for delay-threshold resolution and evidence permission policy in Frontend/tests/unit/contract-management/reminder-permission.test.ts
- [ ] T040 [P] [US3] Create integration test for reminder and evidence workflow in Frontend/tests/integration/contract-management/reminder-evidence-flow.test.ts
- [ ] T041 [P] [US3] Create contract tests for getProgressLegalReminders/listEvidence/deleteEvidence/generateEvidenceBundle in Frontend/tests/integration/contract-management/contracts/evidence-reminder.contract.test.ts

### Implementation for User Story 3

- [ ] T042 [P] [US3] Implement progress legal reminder panel for delay/payment/quality/abandonment/structure alerts in Frontend/src/features/contract-management/components/ProgressLegalReminderPanel.tsx
- [ ] T043 [P] [US3] Implement per-contract delay threshold editor (default 3 days) in Frontend/src/features/contract-management/components/DelayThresholdControl.tsx
- [ ] T044 [P] [US3] Implement structure safety alert card with compliance warnings in Frontend/src/features/contract-management/components/StructureSafetyAlertCard.tsx
- [ ] T045 [US3] Integrate reminder loading and threshold override behavior in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [ ] T046 [P] [US3] Implement evidence manager upload/list/delete UI in Frontend/src/features/contract-management/components/EvidenceManagerPanel.tsx
- [ ] T047 [US3] Enforce role-based evidence action permissions in Frontend/src/features/contract-management/components/EvidenceManagerPanel.tsx
- [ ] T048 [US3] Implement evidence package summary panel in Frontend/src/features/contract-management/components/EvidenceBundlePanel.tsx
- [ ] T049 [US3] Integrate evidence bundle generation action and store wiring in Frontend/src/features/contract-management/state/contractManagementStore.ts

**Checkpoint**: US3 legal-risk and evidence workflow is independently functional and testable.

---

## Phase 6: User Story 4 - Professional Review for Legal/Consulting Roles (Priority: P4)

**Goal**: Provide role-appropriate, read-focused review of risk summaries, clause gaps, and evidence index.

**Independent Test**: Access contracts page as legal/consulting role and verify read-only review experience with complete risk/evidence context.

### Tests for User Story 4

- [ ] T050 [P] [US4] Create unit tests for reviewer visibility and read-only policy in Frontend/tests/unit/contract-management/reviewer-policy.test.ts
- [ ] T051 [P] [US4] Create integration test for legal/consulting review journey in Frontend/tests/integration/contract-management/reviewer-readonly-flow.test.ts

### Implementation for User Story 4

- [ ] T052 [P] [US4] Implement reviewer summary panel for risk totals/high-risk clauses/evidence index in Frontend/src/features/contract-management/components/ReviewerSummaryPanel.tsx
- [ ] T053 [P] [US4] Implement reviewer mode banner and read-only indicators in Frontend/src/features/contract-management/components/ReviewerModeBanner.tsx
- [ ] T054 [US4] Add role-based reviewer rendering path in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [ ] T055 [US4] Add reviewer route access handling in Frontend/src/routes/index.tsx

**Checkpoint**: US4 review flow is independently functional and testable.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Harden quality, performance, localization consistency, and release readiness.

- [ ] T056 [P] Refine zh-HK wording consistency in Frontend/src/features/contract-management/components/
- [ ] T057 [P] Improve accessibility labels and keyboard focus behavior in Frontend/src/features/contract-management/components/
- [ ] T058 [P] Add performance instrumentation marks in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [ ] T059 [P] Add performance assertions for route render and risk-scan response in Frontend/tests/performance/contract-management/contract-management.performance.test.ts
- [ ] T060 [P] Add telemetry event definitions and emitters in Frontend/src/features/contract-management/services/telemetryEvents.ts
- [ ] T061 Update feature usage and validation notes in Frontend/README.md
- [ ] T062 Run full quickstart validation checklist from specs/004-contract-management-page/quickstart.md in specs/004-contract-management-page/quickstart.md

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1): no dependencies.
- Foundational (Phase 2): depends on Phase 1 and blocks all user stories.
- User Story phases (Phase 3-6): each depends on Phase 2.
- Polish (Phase 7): depends on all completed user stories.

### User Story Dependencies

- US1 (P1): depends only on Foundational phase.
- US2 (P2): depends only on Foundational phase.
- US3 (P3): depends only on Foundational phase.
- US4 (P4): depends only on Foundational phase.

### Within Each User Story

- Tests before implementation.
- Core validation/policy logic before page integration.
- Page integration before final story checkpoint.

---

## Parallel Opportunities

- Setup parallel tasks: T002-T005.
- Foundational parallel tasks: T009-T011 and T013-T014.
- US1 parallel tasks: T016-T018 (tests), T019-T021 (components).
- US2 parallel tasks: T028-T030 (tests), T031-T032 (summary UI).
- US3 parallel tasks: T039-T041 (tests), T042-T044 and T046 (UI panels).
- US4 parallel tasks: T050-T051 (tests), T052-T053 (review UI).
- Polish parallel tasks: T056-T060.

---

## Parallel Example: User Story 1

```bash
Task T016: Frontend/tests/unit/contract-management/requiredClauseValidator.test.ts
Task T017: Frontend/tests/integration/contract-management/contract-signing-flow.test.ts
Task T018: Frontend/tests/integration/contract-management/contracts/signing.contract.test.ts

Task T019: Frontend/src/features/contract-management/components/ContractDraftForm.tsx
Task T020: Frontend/src/features/contract-management/components/MaterialSpecSection.tsx
Task T021: Frontend/src/features/contract-management/components/SignatureStatusCard.tsx
```

## Parallel Example: User Story 3

```bash
Task T042: Frontend/src/features/contract-management/components/ProgressLegalReminderPanel.tsx
Task T043: Frontend/src/features/contract-management/components/DelayThresholdControl.tsx
Task T044: Frontend/src/features/contract-management/components/StructureSafetyAlertCard.tsx
Task T046: Frontend/src/features/contract-management/components/EvidenceManagerPanel.tsx
```

---

## Implementation Strategy

### MVP First (US1)

1. Complete Phase 1 and Phase 2.
2. Complete US1 (Phase 3).
3. Validate US1 independent test criteria.
4. Demo or release MVP increment.

### Incremental Delivery

1. Deliver US1 (compliant draft/sign flow).
2. Deliver US2 (pre-sign risk detection).
3. Deliver US3 (in-progress legal reminders + evidence workflow).
4. Deliver US4 (professional review mode).
5. Execute polish and full quickstart validation.

### Team Parallel Strategy

1. Team completes Setup + Foundational together.
2. After Phase 2:
   - Engineer A: US1
   - Engineer B: US2
   - Engineer C: US3
   - Engineer D: US4
3. Merge by story checkpoints and run shared validation gates.
