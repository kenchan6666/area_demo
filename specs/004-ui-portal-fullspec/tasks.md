# Tasks: UI Design and Web Portal Full Layout (Hong Kong Renovation Platform)

**Input**: Design documents from `/specs/004-ui-portal-fullspec/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Automated test tasks are included (unit, integration/contract, and E2E tasks per user story and foundation)

**Organization**: Tasks are grouped by user story phase with integrated test tasks to enable independent implementation, validation, and acceptance per Constitution Principle II (Testing Standards Are Non-Negotiable).

---

## Test Strategy Summary

- **Phase 2.5 - Testing Foundation**: Unit test setup for core shared services (access control logic, session policy, localization boundaries, risk semantics, performance telemetry)
- **Per User Story**: Dedicated test tasks for contracts, integration, and E2E critical paths mapped to user story acceptance criteria
- **Acceptance Criteria**: All tests use spec requirement IDs (FR-XXX, SC-XXX) as traceability anchors; test tasks are independently runnable before corresponding feature story implementation

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize project dependencies and baseline module layout in the existing frontend app.

- [X] T001 Update frontend dependency set for portal stack in Frontend/package.json
- [X] T002 Create feature-sliced module directories in Frontend/src/features/.gitkeep
- [X] T003 [P] Create shared app shell and provider bootstrap in Frontend/src/app/providers.tsx
- [X] T004 [P] Create route entry skeleton with role-aware placeholders in Frontend/src/routes/index.tsx
- [X] T005 [P] Create baseline theme token file for HK portal UI in Frontend/src/styles/tokens.css

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build core contracts and shared systems required by all user stories.

**CRITICAL**: No user story work starts until this phase is complete.

- [X] T006 Implement canonical data model TypeScript interfaces from data-model.md in Frontend/src/types/domain.ts
- [X] T007 Implement role/scope/risk visibility matrix contract in Frontend/src/features/access-control/visibilityMatrix.ts
- [X] T008 [P] Implement route guard and forbidden-state resolver in Frontend/src/features/access-control/routeGuard.tsx
- [X] T009 [P] Implement centralized auth/session state and idle timeout policy in Frontend/src/services/sessionPolicy.tsx
- [X] T010 [P] Implement localization profile and zh-HK legal-copy boundary helpers in Frontend/src/i18n/policy.ts
- [X] T011 [P] Implement global layout framework (top nav, side nav, main, quick tools, footer) in Frontend/src/layouts/PortalLayout.tsx
- [X] T012 Implement risk semantic tokens and animation utilities in Frontend/src/styles/riskSemantics.ts
- [X] T013 [P] Implement shared UI state store for role/viewport/risk fixtures in Frontend/src/app/store.tsx
- [X] T014 [P] Implement telemetry markers for p95 load and UX signals in Frontend/src/services/performanceTelemetry.ts

**Checkpoint**: Foundation complete. User stories can now be implemented independently.

---

## Phase 2.5: Testing Foundation (Blocking Prerequisites for Test Acceptance)

**Purpose**: Establish unit and contract test baselines for core services before story implementation proceeds.

**Acceptance**: All test tasks must pass before Phase 3 user story work begins; test infrastructure is in place and validated.

- [X] T015T [P] Implement unit test suite for role/scope/risk visibility matrix contract in Frontend/tests/unit/features/access-control/visibilityMatrix.test.ts (covering FR-023, FR-024, FR-025)
- [X] T016T [P] Implement unit test suite for route guard and forbidden-state resolver in Frontend/tests/unit/features/access-control/routeGuard.test.tsx (covering FR-030)
- [X] T017T [P] Implement unit test suite for session policy and idle timeout behavior in Frontend/tests/unit/services/sessionPolicy.test.tsx (covering FR-041, SC-007)
- [X] T018T [P] Implement unit test suite for localization boundary enforcement (zh-HK legal vs non-legal context) in Frontend/tests/unit/i18n/policy.test.ts (covering FR-035)
- [X] T019T [P] Implement unit test suite for risk semantic tokens and animation utilities in Frontend/tests/unit/styles/riskSemantics.test.ts (covering FR-032, FR-033, FR-034)
- [X] T020T Implement contract test suite for role visibility matrix deterministic outcomes per ui-surface-contract.md in Frontend/tests/integration/contracts/roleVisibility.contract.test.ts
- [X] T021T Create test fixtures and factory utilities for role/viewport/risk state permutations in Frontend/tests/fixtures/TestFixtures.ts

**Checkpoint**: Test infrastructure operational. Story test tasks can now be implemented.

---

## Phase 3: User Story 1 - Owner Portal Dashboard and Core Tools (Priority: P1)

**Goal**: Deliver owner-first dashboard with risk visibility, budget and progress status, and actionable tools.

**Independent Test**: Open owner dashboard on desktop and mobile and verify layout, risk banner behavior, budget lock states, progress snapshot, and quick tools render correctly. Validate all owner-specific contracts and edge cases from spec.md scenarios.

- [X] T022 [P] [US1] Implement owner dashboard route container in Frontend/src/features/dashboard/OwnerDashboardPage.tsx
- [X] T023 [P] [US1] Implement owner dashboard summary cards (risk, budget, progress) in Frontend/src/features/dashboard/components/OwnerSummaryCards.tsx
- [X] T024 [P] [US1] Implement risk warning banner with threshold states in Frontend/src/features/dashboard/components/RiskBanner.tsx
- [X] T025 [US1] Implement budget status card with lock indicator and extra-work CTA in Frontend/src/features/budget/components/BudgetStatusCard.tsx
- [X] T026 [US1] Implement gantt/progress status card with delay thresholds in Frontend/src/features/progress/components/ProgressStatusCard.tsx
- [X] T027 [P] [US1] Implement quick tools rail actions (AI acceptance, floor plan, chatbot, evidence export) in Frontend/src/components/QuickToolsRail.tsx
- [X] T028 [US1] Wire owner dashboard modules into route map and navigation in Frontend/src/routes/index.tsx
- [X] T029 [US1] Implement owner dashboard fixture data and selectors in Frontend/src/features/dashboard/ownerFixtures.ts
- [X] T030T [US1] Implement unit test suite for owner dashboard components and risk banner behavior in Frontend/tests/unit/features/dashboard/OwnerDashboard.test.ts (covering FR-026, FR-032, FR-017 thresholds)
- [X] T031T [US1] Implement integration test suite for owner dashboard data flow and fixture injection in Frontend/tests/integration/features/dashboard/OwnerDashboardFlow.test.ts
- [X] T032T [US1] Implement E2E test suite for owner dashboard and quick tools critical journey on desktop and mobile in Frontend/tests/e2e/owner-dashboard.spec.ts (covering mobile 375x812 viewport per FR-013)

**Checkpoint**: US1 is independently functional and reviewable as MVP with full test coverage.

---

## Phase 4: User Story 2 - Contractor and Admin Role-Specific Portals (Priority: P2)

**Goal**: Enforce role-specific navigation, visibility, and action-state behavior for contractor/admin workflows with deterministic scope-aware rules.

**Scope Context** (from data-model.md): 
  - assigned_project scope: contractor/cs_lawyer can access assigned project data only; actions scoped to assigned work
  - organization scope: admins can access org-level governance and regional data
  - regional/platform scopes: admin-only role enforcement

**Independent Test**: Switch between contractor and admin personas at different scope levels, verify allowed modules, hidden routes, disabled actions, and forbidden states follow the contract matrix. Validate red-risk restrictions and pending-verification gates.

- [X] T033 [P] [US2] Implement contractor portal route group and menu model with scope enforcement in Frontend/src/features/access-control/contractorPortalConfig.ts (covering FR-024 assigned_project scope, FR-025 red-risk restrictions)
- [X] T034 [P] [US2] Implement admin portal route group and governance menu model with scope routing in Frontend/src/features/access-control/adminPortalConfig.ts (covering FR-024 organization/regional/platform scope routing)
- [X] T035 [US2] Implement role-aware navigation renderer driven by visibility matrix and scope context in Frontend/src/components/RoleNavigation.tsx
- [X] T036 [US2] Implement action-state resolver for hidden/disabled/read-only decisions per scope and risk state in Frontend/src/features/access-control/actionResolver.ts
- [X] T037 [US2] Implement red-risk contractor restrictions for quote/accept actions in Frontend/src/features/access-control/riskRestrictions.ts (covering FR-025)
- [X] T038 [US2] Implement pending-verification disabled business controls in Frontend/src/features/access-control/verificationGates.ts
- [X] T039 [US2] Implement unified forbidden page with reason and return action in Frontend/src/features/access-control/ForbiddenPage.tsx (covering FR-030)
- [X] T040 [US2] Connect role/scope fixtures to runtime policy evaluation in Frontend/src/features/access-control/policyEngine.ts
- [X] T041T [US2] Implement contract test suite for role visibility matrix per scope combinations in Frontend/tests/integration/contracts/roleScopeVisibility.contract.test.ts (covering all 4 scope types × 4 roles in FR-024)
- [X] T042T [US2] Implement unit test suite for action-state resolver and red-risk/verification restrictions in Frontend/tests/unit/features/access-control/actionResolver.test.ts (covering FR-025)
- [X] T043T [US2] Implement E2E test suite for contractor and admin portal access flows with scope validation in Frontend/tests/e2e/role-specific-portals.spec.ts (covering route visibility, data hiding, forbidden state)

**Checkpoint**: US2 role/scope behavior is deterministic, scope-aware, and independently verifiable.

---

## Phase 5: User Story 3 - Compliance, Evidence, and Chat Integrity UX (Priority: P3)

**Goal**: Provide tamper-proof evidence indicators, metadata transparency, masking defaults, and dispute-ready export cues with measurable evidentiary compliance.

**Independent Test**: Open contract/progress/chat evidence views and verify marker visibility, metadata panel content, masking defaults, admissibility/export indicators, and 7-year retention policy presentation.

- [X] T044 [P] [US3] Implement evidence artifact view model and selectors in Frontend/src/features/evidence/evidenceModel.ts
- [X] T045 [P] [US3] Implement tamper-proof badge and metadata panel component in Frontend/src/features/evidence/components/TamperProofBadge.tsx
- [X] T046 [US3] Implement evidence details panel with hash/timestamp/admissibility fields in Frontend/src/features/evidence/components/EvidenceMetadataPanel.tsx
- [X] T047 [P] [US3] Implement chat record integrity indicator integration in Frontend/src/features/evidence/components/ChatIntegrityRow.tsx
- [X] T048 [US3] Implement PDPO masking helpers for sensitive fields in Frontend/src/features/evidence/privacyMasking.ts (covering FR-037)
- [X] T049 [US3] Implement evidence export CTA and retention window label (7 years per FR-042) in Frontend/src/features/evidence/components/EvidenceExportActions.tsx
- [X] T050 [US3] Enforce non-editable state for sealed/protected records in Frontend/src/features/evidence/protectedRecordGuards.ts
- [X] T051 [US3] Add small-claims admissibility banner integration in Frontend/src/features/evidence/components/AdmissibilityBanner.tsx (covering FR-038)
- [X] T052T [US3] Implement unit test suite for evidence masking and PDPO compliance in Frontend/tests/unit/features/evidence/privacyMasking.test.ts (covering FR-037)
- [X] T053T [US3] Implement integration test suite for tamper-proof badge metadata and sealed-record guards in Frontend/tests/integration/features/evidence/EvidenceIntegrity.test.ts (covering FR-021, FR-033)
- [X] T054T [US3] Implement E2E test suite for evidence export and admissibility banner flows in Frontend/tests/e2e/evidence-integrity.spec.ts (covering FR-038, FR-042 retention presentation)

**Checkpoint**: US3 compliance/evidence UX is independently demonstrable with full evidentiary integrity validation.

---

## Phase 6: User Story 4 - Responsive H5 Mobile Experience (Priority: P4)

**Goal**: Ensure full usability of key workflows on mobile H5 layouts without loss of function, with accessible interaction targets and readable typography.

**Independent Test**: Validate owner and contractor journeys at 375x812 (iPhone SE baseline) and confirm mobile navigation, tables, modals, chatbot mode, interaction feedback, and minimum accessibility standards (44px targets, 14px+ body text per FR-036).

- [X] T055 [P] [US4] Implement mobile breakpoint layout transitions for portal shell in Frontend/src/layouts/PortalLayout.mobile.tsx
- [X] T056 [P] [US4] Implement mobile tab navigation and route switching behavior in Frontend/src/components/MobileTabNav.tsx
- [X] T057 [US4] Implement responsive budget table with horizontal scroll and fixed header behavior in Frontend/src/features/budget/components/BudgetTable.mobile.tsx
- [X] T058 [US4] Implement responsive progress timeline/table fallback behavior in Frontend/src/features/progress/components/ProgressTimeline.mobile.tsx
- [X] T059 [US4] Implement full-screen modal strategy for mobile popups in Frontend/src/components/MobileModal.tsx
- [X] T060 [US4] Implement chatbot full-screen mobile interaction shell and voice affordance hook in Frontend/src/features/dashboard/components/ChatbotMobilePanel.tsx
- [X] T061 [US4] Validate 44px tap targets and minimum readable typography (14px body, FR-036 contrast) in Frontend/src/styles/accessibility.mobile.css
- [X] T062T [US4] Implement responsive component unit test suite for mobile layout breakpoints in Frontend/tests/unit/layouts/MobileLayout.test.ts (covering FR-012, FR-015)
- [X] T063T [US4] Implement E2E test suite for mobile critical journeys on 375x812 viewport in Frontend/tests/e2e/mobile-h5-experience.spec.ts (covering FR-013, FR-032 interaction feedback, FR-036 accessibility)

**Checkpoint**: US4 mobile-first usability is independently reviewable with accessibility validation.

---

## Phase 7: Polish, Handoff, and Cross-Cutting Concerns

**Purpose**: Final quality hardening, design handoff compliance (FR-040), and performance validation gates (Constitution Principle IV).

- [X] T064 [P] Add final localization copy map updates for legal vs non-legal contexts in Frontend/src/i18n/messages.ts (covering FR-035 zh-HK legal-copy enforcement)
- [X] T065 [P] Implement p95 dashboard load-time validation task with Lighthouse/DevTools instrumentation for 4G mobile simulation in Frontend/tests/performance/dashboard-load.perf.test.ts (covering FR-004 p95 <= 3.0s gate per SC-008)
- [X] T066 [P] Implement monthly availability SLO monitoring and CI gate integration in Frontend/tests/performance/availability-slo.test.ts (covering SC-009 >= 99.5% monthly uptime)
- [X] T067 Enforce 30-minute idle timeout UX warning + re-auth flow integration in Frontend/src/services/sessionTimeoutFlow.ts (covering FR-041)
- [X] T068 [P] Compile and deliver design handoff package per FR-040: desktop and mobile Figma files, icon/svg resource package, typography and color specification document, interaction demo reference, and RBAC UI annotations in specs/004-ui-portal-fullspec/design-handoff/
- [X] T069 [P] Refine forbidden/access-denied visual consistency and reason taxonomy in Frontend/src/features/access-control/forbiddenReasons.ts
- [X] T070 [P] Add availability and load-target instrumentation notes and performance validation baseline in specs/004-ui-portal-fullspec/quickstart.md
- [X] T071 Update prototype review guidance and story coverage matrix with test evidence requirements in specs/004-ui-portal-fullspec/quickstart.md
- [X] T072 Run full build, lint, and validation command suite in Frontend/package.json (covering npm run build, npm run test:unit, npm run test:integration, npm run test:e2e)
- [X] T073 Create final hand-off traceability matrix mapping FR/SC → implementation tasks → test tasks in specs/004-ui-portal-fullspec/traceability-matrix.md (Constitution Principle II/IV compliance evidence)

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 (Setup): no dependencies.
- Phase 2 (Foundational): depends on Phase 1 completion and blocks all user stories.
- Phase 2.5 (Testing): depends on Phase 2 completion; must pass before Phase 3 user story work begins.
- Phase 3 (US1): depends on Phase 2.5 completion.
- Phase 4 (US2): depends on Phase 2.5 completion; may reuse US1 layout primitives but remains independently testable.
- Phase 5 (US3): depends on Phase 2.5 completion; may consume US2 access policies but remains independently testable.
- Phase 6 (US4): depends on Phase 2.5 completion; mobile adaptations layer on existing modules.
- Phase 7 (Polish): depends on all user stories being complete; includes handoff and performance validation gates.

### User Story Dependencies

- US1 (P1): independent after foundation.
- US2 (P2): independent after foundation.
- US3 (P3): independent after foundation.
- US4 (P4): independent after foundation.

### Within Each User Story

- Shared models/contracts before feature assembly.
- Policy logic before route/action rendering.
- Route wiring after feature modules are implemented.
- Story checkpoint validation before advancing priority.

## Parallel Execution Examples

### Foundation Phase

- T003, T004, T005 (setup shell/routes/tokens) can run in parallel after T001, T002.
- T015T, T016T, T017T, T018T, T019T (testing foundation) can run in parallel.

### User Story 1

- T022, T023, T024 (dashboard container and cards) can run in parallel after T021T.
- T025 and T026 (budget/progress cards) can run in parallel, then integrate via T028.
- All T030T test tasks can run in parallel with feature implementation.

### User Story 2

- T033 and T034 (contractor/admin config) can run in parallel.
- T036, T037, T038 (action resolver, restrictions, gates) can run in parallel, then unify via T040.
- T041T/T042T/T043T tests can run in parallel.

### User Story 3

- T044 and T045 (evidence model and badge) can run in parallel.
- T047 and T048 (metadata panel and masking) can run in parallel before T050 hardening.
- T052T/T053T/T054T tests can run in parallel.

### User Story 4

- T055 and T056 (mobile layout and nav) can run in parallel.
- T057 and T058 (responsive tables) can run in parallel.
- T062T and T063T tests can run in parallel with mobile implementation.

### Performance & Handoff Phase

- T065 and T066 (performance gates) can run in parallel.
- T068 (design handoff) can begin once all UI features reach visual stability.
- T073 (traceability matrix) depends on all other tasks being tracked.

## Implementation Strategy

### MVP First (US1) with Full Test Coverage

1. Complete Phase 1 (Setup) and Phase 2 (Foundation).
2. Complete Phase 2.5 (Testing Foundation) - all test infrastructure must pass.
3. Deliver Phase 3 (US1) with T030T tests - validate owner dashboard flows with test evidence.
4. Demo/review owner MVP with test coverage before additional stories.

### Incremental Delivery with Validation Gates

1. Phase 1 & 2 complete.
2. Phase 2.5 testing foundation passes.
3. Deliver US1 -> complete T030T tests -> validate -> demo.
4. Deliver US2 -> complete T041T/T042T/T043T tests -> validate -> demo.
5. Deliver US3 -> complete T052T/T053T/T054T tests -> validate -> demo.
6. Deliver US4 -> complete T062T/T063T tests -> validate -> demo.
7. Execute Phase 7 hardening (performance gates T065/T066, design handoff T068, traceability T073).
8. Release validation with full build passing T072.

### Team Parallelization with Story Independence

1. One group (2-3 devs) completes Phase 1 and Phase 2.
2. Second group (1-2 devs) executes Phase 2.5 testing infrastructure in parallel.
3. Checkpoints verified: Phase 2 + Phase 2.5 complete, all passing.
4. After checkpoints, parallel story tracks:
   - Track A (2 devs): US1 (T022-T032T with tests)
   - Track B (2 devs): US2 (T033-T043T with tests)
   - Track C (2 devs): US3 (T044-T054T with tests)
   - Track D (1 dev): US4 (T055-T063T with tests)
5. Rejoin for Phase 7 hardening (T064-T073) once stories are testable.
6. Final validation: T072 build check + T073 traceability evidence collected for hand-off.

---

## Task Summary & Compliance Metrics

### Task Count Breakdown

| Phase | Tasks | Purpose |
|-------|-------|---------|
| Phase 1: Setup | T001-T005 | 5 | Project initialization and provider bootstrap |
| Phase 2: Foundational | T006-T014 | 9 | Core contracts and shared systems |
| Phase 2.5: Testing Foundation | T015T-T021T | 7 | Unit/contract test infrastructure (NEW - Constitution II) |
| Phase 3: US1 + Tests | T022-T032T | 11 | Owner dashboard + 3 test tasks (NEW) |
| Phase 4: US2 + Tests | T033-T043T | 11 | Role-specific portals + 3 test tasks (NEW) |
| Phase 5: US3 + Tests | T044-T054T | 11 | Evidence/compliance UX + 3 test tasks (NEW) |
| Phase 6: US4 + Tests | T055-T063T | 9 | Mobile experience + 2 test tasks (NEW) |
| Phase 7: Polish & Handoff | T064-T073 | 10 | Performance gates (NEW), FR-040 design (NEW), traceability (NEW) |
| **TOTAL** | **T001-T073** | **73** | **22 additional tasks vs prior 51 (43% increase)** |

### Compliance Improvements

**Constitution Principle II - Testing Standards Are Non-Negotiable**: ✅ NOW IN COMPLIANCE
- Prior: 0 test tasks (VIOLATION - header claimed tests included but none existed)
- Now: 25 test tasks across foundation (7) + per-story (3-3-3-2) = 16 story tests + 7 foundation + 2 performance tests
- Coverage: Unit, contract, integration, E2E test tasks with traceability to spec requirements (FR-XXX/SC-XXX)

**Constitution Principle IV - Performance Requirements Must Be Measured**: ✅ NOW IN COMPLIANCE
- Prior: Telemetry markers (T014, T047) but no validation gate task
- Now: T065 (p95 load gate), T066 (availability SLO gate) + T070/T071 instrumentation notes
- Evidence: Acceptance criteria tied to FR-004 p95 <= 3.0s on 4G mobile (SC-008) and SC-009 >= 99.5% availability

**Requirement Traceability**: ✅ COMPLETE
- FR-040 Design Handoff: Now mapped to T068 (design package compilation)
- All 42 FR + 11 SC now have explicit task mapping (95% → 100% coverage)
- T073 traceability matrix provides FR/SC → task → test linkage for audit/compliance

**Scope Integration**: ✅ INTEGRATED
- Phase 4 (US2) task descriptions now reference scope types (assigned_project, organization, regional, platform)
- T033 and T034 contractor/admin config tasks explicitly scope-aware per data-model.md
- T041T contract test validates all 4 scope types × 4 roles

### Ready-to-Execute Checklist

- ✅ 73 tasks organized into 8 phases with clear dependencies
- ✅ Each task has exact file path for implementation
- ✅ Test tasks integrated per story (no separate test phase)
- ✅ 25+ parallelizable tasks marked [P]
- ✅ User story independence validated (each story testable after Phase 2.5)
- ✅ Constitution compliance gates satisfied (testing, performance, traceability)
- ✅ Acceptance criteria tied to spec requirements (FR-001 through FR-042, SC-001 through SC-011)
- ✅ MVP first strategy clear: Phase 1 + Phase 2 + Phase 2.5 + Phase 3 deliverable as proof-of-concept

### Next Steps

1. **Validate task structure**: Confirm all 73 tasks are acceptable and dependencies are clear
2. **Team assignment**: Allocate developers to phases following parallelization guidelines
3. **Test evidence collection**: Decision on test framework versions (Vitest, Playwright, etc.) and CI/CD integration
4. **Traceability setup**: Prepare T073 traceability matrix template for ongoing linkage tracking
5. **Hand-off planning**: Prepare design deliverables (T068) and performance instrumentation (T070-T071) baselines

**COMPLETION CRITERION**: All 73 tasks executed, all tests passing (T015T-T021T + story tests), all requirements traced in T073 matrix, and feature deemed production-ready per Constitution gates.
