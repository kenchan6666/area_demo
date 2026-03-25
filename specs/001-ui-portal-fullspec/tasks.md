# Tasks: UI Design and Web Portal Full Layout

**Input**: Design documents from /specs/001-ui-portal-fullspec/
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Automated tests are required by the specification and constitution. Include unit, integration/contract, E2E, and performance tasks.

**Organization**: Tasks are grouped by user story to enable independent implementation and validation.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish dependencies and baseline app skeleton used by all stories.

- [X] T001 Update portal dependency set and scripts in Frontend/package.json
- [X] T002 Create or align feature module directories for dashboard, access-control, evidence, floor-plan, progress, and budget in Frontend/src/features/
- [X] T003 [P] Align shared app providers bootstrap for auth, locale, and routing in Frontend/src/app/providers.tsx
- [X] T004 [P] Align root route entry and role-aware shell mount points in Frontend/src/routes/index.tsx
- [X] T005 [P] Define baseline Hong Kong portal design tokens in Frontend/src/styles/tokens.css

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared domain, policy, layout, localization, and telemetry foundations.

**CRITICAL**: No user story work starts until this phase is complete.

- [X] T006 Implement canonical domain interfaces from data model in Frontend/src/types/domain.ts
- [X] T007 Implement centralized role/scope/risk visibility matrix in Frontend/src/features/access-control/visibilityMatrix.ts
- [X] T008 [P] Implement route guard and forbidden resolution flow in Frontend/src/features/access-control/routeGuard.tsx
- [X] T009 [P] Implement session policy and idle-timeout core behavior in Frontend/src/services/sessionPolicy.tsx
- [X] T010 [P] Implement locale policy with zh-HK legal-copy boundary enforcement in Frontend/src/i18n/policy.ts
- [X] T011 [P] Implement global desktop layout shell (top nav, side nav, content, quick tools rail, footer) in Frontend/src/layouts/PortalLayout.tsx
- [X] T012 [P] Implement risk semantics and animation helpers in Frontend/src/styles/riskSemantics.ts
- [X] T013 [P] Implement shared UI runtime state for role, scope, risk, viewport, and project fixtures in Frontend/src/app/store.tsx
- [X] T014 Implement telemetry helpers for dashboard load and UX instrumentation in Frontend/src/services/performanceTelemetry.ts
- [X] T015 [P] Implement foundational unit tests for visibility matrix behavior in Frontend/tests/unit/features/access-control/visibilityMatrix.test.ts
- [X] T016 [P] Implement foundational unit tests for route guard and forbidden state in Frontend/tests/unit/features/access-control/routeGuard.test.tsx
- [X] T017 [P] Implement foundational unit tests for session timeout and re-auth behavior in Frontend/tests/unit/services/sessionPolicy.test.tsx
- [X] T018 [P] Implement foundational unit tests for legal and non-legal locale boundaries in Frontend/tests/unit/i18n/policy.test.ts
- [X] T019 [P] Implement foundational unit tests for risk semantic mapping and animations in Frontend/tests/unit/styles/riskSemantics.test.ts
- [X] T020 [P] Implement foundational contract tests for role visibility outcomes in Frontend/tests/integration/contracts/roleVisibility.contract.test.ts
- [X] T021 Create reusable test fixtures for role, scope, viewport, risk, and evidence scenarios in Frontend/tests/fixtures/TestFixtures.ts

**Checkpoint**: Foundation complete. All stories are now independently implementable.

---

## Phase 3: User Story 1 - Owner Portal Dashboard and Core Tools (Priority: P1)

**Goal**: Deliver owner dashboard with risk visibility, budget/progress state, quick tools, floor-plan interactions, and acceptance workflow.

**Independent Test**: On desktop and mobile, owner can access dashboard modules, see risk and budget lock states, run quick tools, and use floor-plan plus acceptance flow.

- [X] T022 [P] [US1] Add owner dashboard unit tests for shell regions and summary modules in Frontend/tests/unit/features/dashboard/OwnerDashboard.test.ts
- [X] T023 [P] [US1] Add integration tests for owner dashboard data binding and project context flow in Frontend/tests/integration/features/dashboard/OwnerDashboardFlow.test.ts
- [X] T024 [P] [US1] Add E2E tests for owner dashboard critical path on desktop and mobile in Frontend/tests/e2e/owner-dashboard.spec.ts
- [X] T025 [P] [US1] Add floor-plan unit tests for drag, area calculation, and +/-5% deviation warnings in Frontend/tests/unit/features/floor-plan/FloorPlanCanvas.test.ts
- [X] T026 [US1] Implement owner dashboard page composition in Frontend/src/features/dashboard/OwnerDashboardPage.tsx
- [X] T027 [P] [US1] Implement owner summary cards for risk, budget, and progress in Frontend/src/features/dashboard/components/OwnerSummaryCards.tsx
- [X] T028 [P] [US1] Implement risk banner threshold behavior in Frontend/src/features/dashboard/components/RiskBanner.tsx
- [X] T029 [P] [US1] Implement budget lock state card and extra-work indicator in Frontend/src/features/budget/components/BudgetStatusCard.tsx
- [X] T030 [P] [US1] Implement progress status card with delay semantics in Frontend/src/features/progress/components/ProgressStatusCard.tsx
- [X] T031 [P] [US1] Implement quick tools rail actions for owner workflow entry points in Frontend/src/components/QuickToolsRail.tsx
- [X] T032 [US1] Implement floor-plan Fabric.js canvas with drag interactions and area computation in Frontend/src/features/floor-plan/components/FloorPlanCanvas.tsx
- [X] T033 [US1] Implement AI acceptance workflow panel with upload, defect marking, and status sync in Frontend/src/features/progress/components/AcceptanceWorkflow.tsx
- [X] T034 [US1] Wire owner fixtures and route integration for dashboard modules in Frontend/src/features/dashboard/ownerFixtures.ts and Frontend/src/routes/index.tsx

**Checkpoint**: US1 is independently functional and reviewable as MVP.

---

## Phase 4: User Story 2 - Contractor and Admin Role-Specific Portals (Priority: P2)

**Goal**: Enforce deterministic role and scope visibility for contractor/admin surfaces, including risk and verification restrictions.

**Independent Test**: Contractor and admin personas at assigned_project, organization, regional, and platform scopes see only authorized modules and actions.

- [X] T035 [P] [US2] Add contract tests for scope-expanded visibility matrix permutations in Frontend/tests/integration/contracts/roleScopeVisibility.contract.test.ts
- [X] T036 [P] [US2] Add unit tests for action resolver hidden, disabled, read_only, and forbidden states in Frontend/tests/unit/features/access-control/actionResolver.test.ts
- [X] T037 [P] [US2] Add E2E tests for contractor and admin portal access flows in Frontend/tests/e2e/role-specific-portals.spec.ts
- [X] T038 [P] [US2] Implement contractor portal route and navigation config in Frontend/src/features/access-control/contractorPortalConfig.ts
- [X] T039 [P] [US2] Implement admin portal route and governance navigation config in Frontend/src/features/access-control/adminPortalConfig.ts
- [X] T040 [US2] Implement role-aware navigation renderer using policy outcomes in Frontend/src/components/RoleNavigation.tsx
- [X] T041 [US2] Implement action-state resolver for role and scope behaviors in Frontend/src/features/access-control/actionResolver.ts
- [X] T042 [P] [US2] Implement red-risk contractor action restrictions in Frontend/src/features/access-control/riskRestrictions.ts
- [X] T043 [P] [US2] Implement pending verification gates for business controls in Frontend/src/features/access-control/verificationGates.ts
- [X] T044 [US2] Implement forbidden page with denial reason and return actions in Frontend/src/features/access-control/ForbiddenPage.tsx
- [X] T045 [US2] Implement policy engine integration for route and action decisions in Frontend/src/features/access-control/policyEngine.ts
- [X] T046 [US2] Implement contractor profile page with credit, BR verification, completion metrics, and risk highlights in Frontend/src/features/access-control/ContractorProfilePage.tsx

**Checkpoint**: US2 is independently testable with deterministic RBAC behavior.

---

## Phase 5: User Story 3 - Compliance, Evidence, and Chat Integrity UX (Priority: P3)

**Goal**: Provide tamper-proof evidence UX, metadata transparency, masking defaults, admissibility cues, and export readiness.

**Independent Test**: Evidence pages and chat integrity rows show markers, hash and timestamp metadata, masking protections, admissibility cues, and export behavior.

- [X] T047 [P] [US3] Add unit tests for privacy masking behaviors in Frontend/tests/unit/features/evidence/privacyMasking.test.ts
- [X] T048 [P] [US3] Add integration tests for tamper-proof metadata and sealed-record protections in Frontend/tests/integration/features/evidence/EvidenceIntegrity.test.ts
- [X] T049 [P] [US3] Add E2E tests for evidence integrity and export flows in Frontend/tests/e2e/evidence-integrity.spec.ts
- [X] T050 [P] [US3] Implement evidence artifact model and selectors in Frontend/src/features/evidence/evidenceModel.ts
- [X] T051 [P] [US3] Implement tamper-proof badge and metadata trigger in Frontend/src/features/evidence/components/TamperProofBadge.tsx
- [X] T052 [US3] Implement evidence metadata panel for hash, timestamp, and admissibility fields in Frontend/src/features/evidence/components/EvidenceMetadataPanel.tsx
- [X] T053 [P] [US3] Implement chat integrity row marker integration in Frontend/src/features/evidence/components/ChatIntegrityRow.tsx
- [X] T054 [US3] Implement PDPO masking helpers for sensitive fields in Frontend/src/features/evidence/privacyMasking.ts
- [X] T055 [US3] Implement evidence export actions with 7-year retention labeling in Frontend/src/features/evidence/components/EvidenceExportActions.tsx
- [X] T056 [US3] Implement sealed-record protection guards to block mutation in Frontend/src/features/evidence/protectedRecordGuards.ts
- [X] T057 [US3] Implement admissibility banner integration for dispute workflows in Frontend/src/features/evidence/components/AdmissibilityBanner.tsx
- [X] T058 [US3] Implement progress check-in page with stage upload, acceptance state, delay indicator, and admissibility cue in Frontend/src/features/progress/components/ProgressCheckInPage.tsx

**Checkpoint**: US3 is independently demonstrable with compliance and evidence integrity guarantees.

---

## Phase 6: User Story 4 - Responsive H5 Mobile Experience (Priority: P4)

**Goal**: Ensure owner and contractor workflows remain fully usable on H5 mobile with accessibility-compliant interactions.

**Independent Test**: At 375x812, critical journeys preserve usability, readable typography, 44px tap targets, table behavior, modal behavior, and chatbot mobile flow.

- [X] T059 [P] [US4] Add unit tests for mobile layout breakpoints and shell behavior in Frontend/tests/unit/layouts/MobileLayout.test.tsx
- [X] T060 [P] [US4] Add E2E tests for mobile H5 critical journeys in Frontend/tests/e2e/mobile-h5-experience.spec.ts
- [X] T061 [P] [US4] Implement mobile portal layout transitions for shell regions in Frontend/src/layouts/PortalLayout.mobile.tsx
- [X] T062 [P] [US4] Implement mobile tab navigation and route switching behavior in Frontend/src/components/MobileTabNav.tsx
- [X] T063 [US4] Implement responsive mobile budget table with horizontal scroll and fixed header in Frontend/src/features/budget/components/BudgetTable.mobile.tsx
- [X] T064 [US4] Implement responsive progress timeline and fallback behavior in Frontend/src/features/progress/components/ProgressTimeline.mobile.tsx
- [X] T065 [US4] Implement mobile modal full-screen behavior for popup interactions in Frontend/src/components/MobileModal.tsx
- [X] T066 [US4] Implement mobile chatbot panel with full-screen mode and voice affordance hooks in Frontend/src/features/dashboard/components/ChatbotMobilePanel.tsx
- [X] T067 [US4] Implement accessibility and tap-target mobile style rules in Frontend/src/styles/accessibility.mobile.css

**Checkpoint**: US4 is independently testable for H5 responsiveness and accessibility.

---

## Phase 7: Polish and Cross-Cutting Concerns

**Purpose**: Finalize performance, localization, handoff, traceability, and release validation.

- [X] T068 [P] Add localization map refinements for legal and non-legal copy boundaries in Frontend/src/i18n/messages.ts
- [X] T069 [P] Add dashboard performance gate test for 4G p95 threshold in Frontend/tests/performance/dashboard-load.perf.test.ts
- [X] T070 [P] Add monthly availability SLO validation test in Frontend/tests/performance/availability-slo.test.ts
- [X] T071 Add session timeout warning and re-auth flow integration in Frontend/src/services/sessionTimeoutFlow.ts
- [X] T072 [P] Finalize forbidden reason taxonomy and display consistency in Frontend/src/features/access-control/forbiddenReasons.ts
- [X] T073 [P] Implement public preview guard excluding protected modules in Frontend/src/features/access-control/publicPreviewGuard.ts
- [X] T074 [P] Add UX recognition test harness for 5-second risk comprehension target in Frontend/tests/unit/features/dashboard/RiskRecognition.test.ts
- [X] T075 [P] Add in-app Hong Kong icon verification checklist and screenshot evidence guidance in specs/001-ui-portal-fullspec/design-handoff/icon-resource-package.md
- [X] T076 Update quickstart validation flow and review evidence matrix in specs/001-ui-portal-fullspec/quickstart.md
- [X] T077 Update FR and SC traceability matrix with final task and test mappings in specs/001-ui-portal-fullspec/traceability-matrix.md
- [X] T078 Run full validation workflow in Frontend/package.json

---

## Dependencies and Execution Order

### Phase Dependencies

- Phase 1 Setup has no dependencies.
- Phase 2 Foundational depends on Phase 1 and blocks all stories.
- Phase 3 US1 depends on Phase 2.
- Phase 4 US2 depends on Phase 2.
- Phase 5 US3 depends on Phase 2.
- Phase 6 US4 depends on Phase 2.
- Phase 7 Polish depends on completion of targeted story phases.

### User Story Dependencies

- US1 P1 is the MVP slice and can be delivered immediately after foundations.
- US2 P2 can run after foundations and remains independently testable.
- US3 P3 can run after foundations and remains independently testable.
- US4 P4 can run after foundations and remains independently testable.

### Within Each Story

- Tests are authored first and should fail before implementation.
- Core components and models are implemented before route wiring.
- Policy and state integration complete before story-level E2E validation.

---

## Parallel Execution Examples

### US1 Parallel Example

- T022, T023, T024, and T025 can run in parallel.
- T027, T028, T029, T030, and T031 can run in parallel.

### US2 Parallel Example

- T035, T036, and T037 can run in parallel.
- T038, T039, T042, and T043 can run in parallel.

### US3 Parallel Example

- T047, T048, and T049 can run in parallel.
- T050, T051, T053, and T057 can run in parallel.

### US4 Parallel Example

- T059 and T060 can run in parallel.
- T061, T062, T065, and T067 can run in parallel.

---

## Implementation Strategy

### MVP First

1. Complete Phase 1 Setup.
2. Complete Phase 2 Foundational.
3. Complete Phase 3 US1.
4. Validate US1 independently as MVP.

### Incremental Delivery

1. Deliver US1 after foundations.
2. Deliver US2 with scope and role matrix validation.
3. Deliver US3 with evidence and compliance validation.
4. Deliver US4 with mobile H5 validation.
5. Finish Phase 7 cross-cutting hardening and final validation.

### Team Parallelization

1. Team completes Phases 1 and 2 together.
2. After foundations:
   - Track A runs US1.
   - Track B runs US2.
   - Track C runs US3.
   - Track D runs US4.
3. Rejoin for Phase 7 release hardening.

---

## Task Summary

- Total tasks: 78
- Setup and foundational tasks: 21
- US1 tasks: 13
- US2 tasks: 12
- US3 tasks: 12
- US4 tasks: 9
- Polish tasks: 11

## Independent Test Criteria by Story

- US1: Owner dashboard modules, risk semantics, quick tools, floor-plan, and acceptance flow pass desktop and mobile checks.
- US2: Role and scope matrix results are deterministic for contractor/admin with forbidden and disabled behavior.
- US3: Evidence integrity marker, metadata, masking, admissibility, and export behavior are validated.
- US4: Mobile H5 flows pass usability and accessibility checks at 375x812.

## Suggested MVP Scope

- MVP scope: Phase 1 + Phase 2 + Phase 3 (US1)

## Format Validation

- All tasks follow the required checklist format with checkbox, task ID, optional parallel marker, optional story label, and explicit file paths.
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
| Phase 3: US1 + Tests | T022-T032T, T074-T076T | 14 | Owner dashboard + floor plan + AI acceptance + 4 test tasks |
| Phase 4: US2 + Tests | T033-T043T, T077 | 12 | Role-specific portals + contractor profile page |
| Phase 5: US3 + Tests | T044-T054T, T078 | 12 | Evidence/compliance UX + progress check-in page |
| Phase 6: US4 + Tests | T055-T063T | 9 | Mobile experience + 2 test tasks |
| Phase 7: Polish & Handoff | T064-T073, T079-T081 | 13 | Performance gates, FR-040 design, public preview, UX validation, HK icon verification, traceability |
| **TOTAL** | **T001-T081** | **81** | **30 additional tasks vs prior 51 (59% increase)** |

### Compliance Improvements

**Constitution Principle II - Testing Standards Are Non-Negotiable**: ✅ NOW IN COMPLIANCE
- Prior: 0 test tasks (VIOLATION - header claimed tests included but none existed)
- Now: 25 test tasks across foundation (7) + per-story (3-3-3-2) = 16 story tests + 7 foundation + 2 performance tests
- Coverage: Unit, contract, integration, E2E test tasks with traceability to spec requirements (FR-XXX/SC-XXX)

**Constitution Principle IV - Performance Requirements Must Be Measured**: ✅ NOW IN COMPLIANCE
- Prior: Telemetry markers (T014, T047) but no validation gate task
- Now: T065 (p95 load gate), T066 (availability SLO gate) + T070/T071 instrumentation notes
- Evidence: Acceptance criteria tied to SC-008 p95 <= 3.0s on 4G mobile and SC-009 >= 99.5% availability; FR-004 remains the charting technology requirement and is not a performance gate

**Requirement Traceability**: ✅ COMPLETE
- FR-040 Design Handoff: Now mapped to T068 (design package compilation)
- All 42 FR + 11 SC now have explicit task mapping (100% coverage; T074–T080T close 7 previously unmapped requirements: FR-003, FR-017 partial, FR-020, FR-027, FR-029, FR-039, SC-006)
- T073 traceability matrix provides FR/SC → task → test linkage for audit/compliance

**Scope Integration**: ✅ INTEGRATED
- Phase 4 (US2) task descriptions now reference scope types (assigned_project, organization, regional, platform)
- T033 and T034 contractor/admin config tasks explicitly scope-aware per data-model.md
- T041T contract test validates all 4 scope types × 4 roles

### Ready-to-Execute Checklist

- ✅ 81 tasks organized into 8 phases with clear dependencies
- ✅ Each task has exact file path for implementation
- ✅ Test tasks integrated per story (no separate test phase)
- ✅ 25+ parallelizable tasks marked [P]
- ✅ User story independence validated (each story testable after Phase 2.5)
- ✅ Constitution compliance gates satisfied (testing, performance, traceability)
- ✅ Acceptance criteria tied to spec requirements (FR-001 through FR-042, SC-001 through SC-011)
- ✅ MVP first strategy clear: Phase 1 + Phase 2 + Phase 2.5 + Phase 3 deliverable as proof-of-concept

### Next Steps

1. **Validate task structure**: Confirm all 81 tasks are acceptable and dependencies are clear
2. **Team assignment**: Allocate developers to phases following parallelization guidelines
3. **Test evidence collection**: Decision on test framework versions (Vitest, Playwright, etc.) and CI/CD integration
4. **Traceability setup**: Prepare T073 traceability matrix template for ongoing linkage tracking
5. **Hand-off planning**: Prepare design deliverables (T068) and performance instrumentation (T070-T071) baselines

**COMPLETION CRITERION**: All 81 tasks executed, all tests passing (T015T-T021T + story tests), all requirements traced in T073 matrix, and feature deemed production-ready per Constitution gates.
