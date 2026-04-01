# Tasks: Contract Management Page

**Input**: Design documents from `/specs/004-contract-management-page/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/frontend-mock-contracts.md, quickstart.md

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create frontend feature scaffolding for contract-management with mock-data workflow.

- [x] T001 Create feature module folders in Frontend/src/features/contract-management/{components,mock,services,state}
- [x] T002 [P] Create Frontend/src/features/contract-management/ContractManagementPage.tsx with page shell placeholder
- [x] T003 [P] Create Frontend/src/features/contract-management/mock/contractWorkspace.fixture.ts with base case fixture schema
- [x] T004 [P] Create Frontend/src/features/contract-management/mock/disputeEvidence.fixture.ts with evidence fixture schema
- [x] T005 [P] Add contract-management locale key stubs in Frontend/src/i18n/messages/zh-HK.json
- [x] T006 [P] Add contract-management route constants in Frontend/src/features/contract-management/constants.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement shared contracts, state, and policy infrastructure required by all user stories.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T007 Define contract-management domain interfaces in Frontend/src/features/contract-management/types.ts
- [x] T008 Implement mock service adapter interface in Frontend/src/features/contract-management/services/contractServiceAdapter.ts
- [x] T009 [P] Implement contract workspace mock service in Frontend/src/features/contract-management/services/contractMockService.ts
- [x] T010 [P] Implement risk scan mock service in Frontend/src/features/contract-management/services/riskMockService.ts
- [x] T011 [P] Implement evidence mock service in Frontend/src/features/contract-management/services/evidenceMockService.ts
- [x] T012 Implement contract management state store in Frontend/src/features/contract-management/state/contractManagementStore.ts
- [x] T013 [P] Implement evidence permission evaluator (case-role view, uploader/owner edit-delete) in Frontend/src/features/contract-management/services/permissionPolicy.ts
- [x] T014 [P] Implement audit event helper with 7-year retention metadata in Frontend/src/features/contract-management/services/auditTrail.ts
- [x] T015 Wire /contracts route to ContractManagementPage in Frontend/src/routes/index.tsx
- [x] T016 Create shared legal disclaimer component in Frontend/src/features/contract-management/components/LegalDisclaimer.tsx

**Checkpoint**: Foundation ready - user story implementation can begin.

---

## Phase 3: User Story 1 - Create and Sign a Compliant Contract (Priority: P1) 🎯 MVP

**Goal**: Let owners create contract drafts, complete mandatory clauses, and activate contracts only after owner+contractor signatures.

**Independent Test**: Open /contracts with mock data, complete mandatory fields, verify sign-blocking on missing clauses, and verify contract activates only after both signatures.

### Tests for User Story 1

- [x] T047 [P] [US1] Create unit tests for required clause validator and signature activation guards in Frontend/tests/unit/contract-management/requiredClauseValidator.test.ts
- [x] T048 [P] [US1] Create integration test for draft-save and sign-blocking flow in Frontend/tests/integration/contract-management/contract-signing-flow.test.ts
- [x] T049 [P] [US1] Create contract tests for save/sign/ack interfaces in Frontend/tests/integration/contract-management/contracts/signing.contract.test.ts

### Implementation for User Story 1

- [x] T017 [P] [US1] Implement ContractDraftForm clause sections (scope, timeline, payment, warranty, insurance, dispute path) in Frontend/src/features/contract-management/components/ContractDraftForm.tsx
- [x] T050 [P] [US1] Implement material specification fields (brand/model/grade/spec) and validation in Frontend/src/features/contract-management/components/MaterialSpecSection.tsx
- [x] T018 [P] [US1] Implement SignatureStatusCard with owner/contractor signature states in Frontend/src/features/contract-management/components/SignatureStatusCard.tsx
- [x] T019 [US1] Implement required-clause completeness validator in Frontend/src/features/contract-management/services/requiredClauseValidator.ts
- [x] T020 [US1] Implement payment-threshold risk acknowledgment workflow (>60%) in Frontend/src/features/contract-management/components/PaymentRiskAckModal.tsx
- [x] T021 [US1] Integrate draft save flow with validation error handling in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [x] T022 [US1] Integrate sign action gating (required clauses + payment acknowledgment) in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [x] T023 [US1] Enforce dual-signature activation transition in Frontend/src/features/contract-management/services/contractMockService.ts
- [x] T024 [US1] Add audit log writes for create/update/ack/sign actions in Frontend/src/features/contract-management/state/contractManagementStore.ts

**Checkpoint**: US1 is fully functional and independently testable (MVP).

---

## Phase 4: User Story 2 - Detect Contract and Quote Risks Before Commitment (Priority: P2)

**Goal**: Provide clause and quotation risk analysis with green/yellow/red classification and remediation guidance.

**Independent Test**: Load a draft with missing/ambiguous clauses and abnormal quote items, run risk scan, and verify deterministic color states with suggested fixes.

### Implementation for User Story 2

### Tests for User Story 2

- [x] T051 [P] [US2] Create unit tests for risk level mapping (green/yellow/red) in Frontend/tests/unit/contract-management/riskMapping.test.ts
- [x] T052 [P] [US2] Create integration test for clause+quote risk scan rendering in Frontend/tests/integration/contract-management/risk-scan-flow.test.ts
- [x] T053 [P] [US2] Create contract tests for scanContractRisks response schema in Frontend/tests/integration/contract-management/contracts/risk-scan.contract.test.ts

### Implementation for User Story 2

- [x] T025 [P] [US2] Implement RiskFindingsPanel UI for clause and quote findings in Frontend/src/features/contract-management/components/RiskFindingsPanel.tsx
- [x] T026 [P] [US2] Implement risk summary badges (green/yellow/red counters) in Frontend/src/features/contract-management/components/RiskSummaryBar.tsx
- [x] T027 [US2] Implement contract risk scan trigger and loading/error states in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [x] T028 [US2] Implement deterministic risk-level mapping utilities in Frontend/src/features/contract-management/services/riskMapping.ts
- [x] T029 [US2] Implement clause issue rendering with plain-language explanations in Frontend/src/features/contract-management/components/ClauseIssueList.tsx
- [x] T030 [US2] Implement quote variance and missing-work rendering in Frontend/src/features/contract-management/components/QuoteVarianceList.tsx
- [x] T054 [US2] Implement variation/change-order tracking (後加/後減) model + UI workflow in Frontend/src/features/contract-management/components/VariationOrderPanel.tsx
- [x] T055 [US2] Persist variation/change-order records with audit linkage in Frontend/src/features/contract-management/services/contractMockService.ts

**Checkpoint**: US2 delivers independent pre-sign risk detection and explanation.

---

## Phase 5: User Story 3 - Manage In-Progress Legal and Quality Risks (Priority: P3)

**Goal**: Show in-progress legal reminders and support dispute evidence capture and bundle generation.

**Independent Test**: Simulate delayed progress and dispute state, verify reminder threshold behavior, evidence permission controls, and evidence bundle summary generation.

### Tests for User Story 3

- [x] T056 [P] [US3] Create unit tests for delay threshold application and evidence permission policy in Frontend/tests/unit/contract-management/reminder-permission.test.ts
- [x] T057 [P] [US3] Create integration test for reminder + evidence workflow in Frontend/tests/integration/contract-management/reminder-evidence-flow.test.ts
- [x] T058 [P] [US3] Create contract tests for reminder/evidence/bundle interfaces in Frontend/tests/integration/contract-management/contracts/evidence-reminder.contract.test.ts

### Implementation for User Story 3

- [x] T031 [P] [US3] Implement ProgressLegalReminderPanel with delay/payment/quality/structure reminder cards in Frontend/src/features/contract-management/components/ProgressLegalReminderPanel.tsx
- [x] T032 [P] [US3] Implement per-contract delay threshold editor (default 3 days) in Frontend/src/features/contract-management/components/DelayThresholdControl.tsx
- [x] T033 [P] [US3] Implement StructureSafetyAlertCard in Frontend/src/features/contract-management/components/StructureSafetyAlertCard.tsx
- [x] T034 [US3] Integrate reminder loading and threshold application in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [x] T035 [P] [US3] Implement EvidenceManagerPanel upload/list/delete actions in Frontend/src/features/contract-management/components/EvidenceManagerPanel.tsx
- [x] T036 [US3] Enforce evidence permission checks on UI actions in Frontend/src/features/contract-management/components/EvidenceManagerPanel.tsx
- [x] T037 [US3] Implement evidence package summary generation and preview in Frontend/src/features/contract-management/components/EvidenceBundlePanel.tsx

**Checkpoint**: US3 supports independent in-progress legal monitoring and dispute evidence workflow.

---

## Phase 6: User Story 4 - Professional Review for Legal/Consulting Roles (Priority: P4)

**Goal**: Provide legal/consulting role with efficient read-focused review of risk summaries, clause gaps, and evidence index.

**Independent Test**: Enter /contracts as legal-consulting role in mock runtime and verify review summary surfaces are visible with correct read-only permissions.

### Tests for User Story 4

- [x] T059 [P] [US4] Create unit tests for reviewer-mode visibility policy in Frontend/tests/unit/contract-management/reviewer-policy.test.ts
- [x] T060 [P] [US4] Create integration test for legal/consulting read-only review path in Frontend/tests/integration/contract-management/reviewer-readonly-flow.test.ts

### Implementation for User Story 4

- [x] T038 [P] [US4] Implement reviewer summary panel (risk totals, high-risk clauses, evidence index) in Frontend/src/features/contract-management/components/ReviewerSummaryPanel.tsx
- [x] T039 [P] [US4] Implement role-aware read-only mode banner in Frontend/src/features/contract-management/components/ReviewerModeBanner.tsx
- [x] T040 [US4] Add role-based rendering branch for reviewer mode in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [x] T041 [US4] Add reviewer navigation shortcut and permissions check in Frontend/src/routes/index.tsx

**Checkpoint**: US4 independently supports professional review workflow.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final hardening across all stories.

- [x] T042 [P] Refine zh-HK wording consistency across contract-management components in Frontend/src/features/contract-management/components/
- [x] T043 [P] Improve accessibility labels/focus order for forms and evidence controls in Frontend/src/features/contract-management/components/
- [x] T044 [P] Add performance instrumentation marks for /contracts initial render and risk scan interaction in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [x] T045 Update feature documentation and usage notes in Frontend/README.md
- [x] T046 Run quickstart validation checklist in specs/004-contract-management-page/quickstart.md
- [x] T061 [P] Add performance assertion test for /contracts initial render <=2.5s in Frontend/tests/performance/contract-management/contracts-route-render.perf.test.ts
- [x] T062 [P] Add performance assertion test for risk scan interaction <=500ms in Frontend/tests/performance/contract-management/risk-scan-response.perf.test.ts
- [x] T063 [P] Add telemetry event schema for SC measurement (draft_complete, risk_scan_complete, evidence_bundle_generated, reminder_actioned) in Frontend/src/features/contract-management/services/telemetryEvents.ts
- [x] T064 Add telemetry emission wiring in Frontend/src/features/contract-management/ContractManagementPage.tsx
- [x] T065 Add telemetry verification integration test in Frontend/tests/integration/contract-management/telemetry-events.test.ts

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Starts immediately.
- **Phase 2 (Foundational)**: Depends on Phase 1 completion and blocks all user stories.
- **Phase 3-6 (User Stories)**: Depend on Phase 2 completion.
- **Phase 7 (Polish)**: Depends on completion of all targeted user stories.

### User Story Dependencies

- **US1 (P1)**: Starts after Phase 2; no dependency on other stories.
- **US2 (P2)**: Starts after Phase 2; independent of US1, but can reuse US1 page scaffolding.
- **US3 (P3)**: Starts after Phase 2; independent of US1/US2.
- **US4 (P4)**: Starts after Phase 2; can run independently using shared mock data and permissions.

### Recommended Delivery Order

1. Complete Phase 1 and Phase 2.
2. Deliver US1 as MVP and validate independently.
3. Deliver US2, then US3, then US4.
4. Execute Phase 7 polish and final validation.

---

## Parallel Opportunities

- **Setup parallel tasks**: T002, T003, T004, T005, T006.
- **Foundational parallel tasks**: T009, T010, T011, T013, T014 (after T007/T008).
- **US1 parallel tasks**: T017 and T018 can run together; T020 can run in parallel with T019.
- **US2 parallel tasks**: T025 and T026 can run together; T029 and T030 can run together; T054 can run in parallel after T025.
- **US3 parallel tasks**: T031, T032, T033, T035 can run in parallel.
- **US4 parallel tasks**: T038 and T039 can run in parallel.
- **Polish parallel tasks**: T042, T043, T044, T061, T062, T063.

---

## Parallel Example: User Story 1

```bash
# Parallel UI component work
Task T017: ContractDraftForm in Frontend/src/features/contract-management/components/ContractDraftForm.tsx
Task T018: SignatureStatusCard in Frontend/src/features/contract-management/components/SignatureStatusCard.tsx

# Parallel gating logic work
Task T019: requiredClauseValidator in Frontend/src/features/contract-management/services/requiredClauseValidator.ts
Task T020: PaymentRiskAckModal in Frontend/src/features/contract-management/components/PaymentRiskAckModal.tsx
```

## Parallel Example: User Story 2

```bash
Task T025: RiskFindingsPanel in Frontend/src/features/contract-management/components/RiskFindingsPanel.tsx
Task T026: RiskSummaryBar in Frontend/src/features/contract-management/components/RiskSummaryBar.tsx
Task T029: ClauseIssueList in Frontend/src/features/contract-management/components/ClauseIssueList.tsx
Task T030: QuoteVarianceList in Frontend/src/features/contract-management/components/QuoteVarianceList.tsx
```

## Parallel Example: User Story 3

```bash
Task T031: ProgressLegalReminderPanel in Frontend/src/features/contract-management/components/ProgressLegalReminderPanel.tsx
Task T032: DelayThresholdControl in Frontend/src/features/contract-management/components/DelayThresholdControl.tsx
Task T033: StructureSafetyAlertCard in Frontend/src/features/contract-management/components/StructureSafetyAlertCard.tsx
Task T035: EvidenceManagerPanel in Frontend/src/features/contract-management/components/EvidenceManagerPanel.tsx
```

## Parallel Example: User Story 4

```bash
Task T038: ReviewerSummaryPanel in Frontend/src/features/contract-management/components/ReviewerSummaryPanel.tsx
Task T039: ReviewerModeBanner in Frontend/src/features/contract-management/components/ReviewerModeBanner.tsx
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Finish Setup (Phase 1) and Foundational (Phase 2).
2. Implement US1 (Phase 3) completely.
3. Validate the independent US1 acceptance flow on `/contracts`.
4. Demo MVP before moving to additional stories.

### Incremental Delivery

1. US1: compliant drafting/signing gates.
2. US2: pre-sign risk detection.
3. US3: in-progress legal reminders and dispute evidence flow.
4. US4: professional read-only review mode.
5. Polish: accessibility/performance/consistency and quickstart validation.

### Team Parallel Strategy

1. Team completes Phases 1-2 together.
2. Then split by story:
   - Developer A: US1
   - Developer B: US2
   - Developer C: US3
   - Developer D: US4
3. Merge at story checkpoints and run shared validation.
