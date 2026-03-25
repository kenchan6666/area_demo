# Tasks: Web Portal Layout - Full Layout Structure (MVP)

**Input**: Design documents from `/specs/002-portal-layout-structure/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Automated tests are required by the feature specification, plan, and constitution. Include unit, integration/contract, E2E, accessibility, and performance validation where they anchor a story or cross-cutting requirement.

**Organization**: Tasks are grouped by user story so each story can be implemented, validated, and demonstrated independently after the foundational phase.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare the existing Frontend app for the owner-layout MVP without yet completing story-specific behavior.

- [X] T001 Align feature route entry and owner portal shell mount points in Frontend/src/routes/index.tsx
- [X] T002 Create owner portal fixture scaffolding for projects, navigation items, chatbot status, and module placeholders in Frontend/src/features/dashboard/ownerFixtures.ts
- [X] T003 [P] Define owner-portal design tokens for navbar height, sidebar width, grid spacing, footer, and lock-state colors in Frontend/src/styles/tokens.css
- [X] T004 [P] Add baseline responsive and accessibility shell styles for desktop and mobile owner layouts in Frontend/src/styles/accessibility.mobile.css

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the shared state, policy, layout, and localization infrastructure required by all user stories.

**CRITICAL**: No user story work should begin until this phase is complete.

- [X] T005 Extend owner session, active project, chatbot status, navigation, and forbidden-state domain types in Frontend/src/types/domain.ts
- [X] T006 Implement active-project selection and locale preference state management in Frontend/src/app/store.tsx
- [X] T007 [P] Implement zh-HK default locale policy, override handling, and shell copy resolution in Frontend/src/i18n/policy.ts and Frontend/src/i18n/messages.ts
- [X] T008 [P] Implement personal-scope owner visibility matrix and direct-route denial policy in Frontend/src/features/access-control/visibilityMatrix.ts and Frontend/src/features/access-control/policyEngine.ts
- [X] T009 [P] Implement explicit forbidden route handling and denial taxonomy in Frontend/src/features/access-control/routeGuard.tsx, Frontend/src/features/access-control/ForbiddenPage.tsx, and Frontend/src/features/access-control/forbiddenReasons.ts
- [X] T010 [P] Implement reusable fixed desktop/mobile portal shell with navbar, sidebar drawer, content grid, and footer slots in Frontend/src/layouts/PortalLayout.tsx and Frontend/src/layouts/PortalLayout.mobile.tsx
- [X] T011 [P] Implement shared owner navigation renderer and sidebar model integration in Frontend/src/components/RoleNavigation.tsx
- [X] T012 Implement dashboard telemetry markers, chatbot outage status helpers, and chatbot availability health check in Frontend/src/services/performanceTelemetry.ts, Frontend/src/services/sessionTimeoutFlow.ts, and Frontend/src/services/chatbotHealthService.ts
- [X] T013 [P] Implement foundational route/locale/visibility unit coverage in Frontend/tests/unit/features/access-control/routeGuard.test.tsx, Frontend/tests/unit/i18n/policy.test.ts, and Frontend/tests/unit/features/access-control/visibilityMatrix.test.ts
- [X] T014 [P] Implement foundational contract coverage for hidden navigation, forbidden deep links, and locale invariants in Frontend/tests/integration/contracts/roleVisibility.contract.test.ts, Frontend/tests/integration/contracts/roleScopeVisibility.contract.test.ts, and Frontend/tests/integration/contracts/localization.contract.test.ts
- [X] T015 [P] Create shared owner portal test fixtures for projects, budget states, risk events, contractor states, and chatbot health scenarios in Frontend/tests/fixtures/TestFixtures.ts

**Checkpoint**: Foundation complete. User stories can now be implemented and validated independently.

---

## Phase 3: User Story 1 - Owner Views Project Dashboard at a Glance (Priority: P1)

**Goal**: Deliver the owner dashboard shell with fixed navbar, sidebar, footer, risk banner, gantt card, budget card, and active-project switching.

**Independent Test**: Load the portal as an authenticated owner on desktop and mobile, verify the fixed navbar/sidebar/footer shell, risk banner state, gantt state, budget lock state, and active-project rebinding without relying on quick tools or chatbot support.

- [X] T016 [P] [US1] Add owner dashboard shell rendering tests for navbar, sidebar, footer, and core cards in Frontend/tests/unit/features/dashboard/OwnerDashboard.test.ts
- [X] T017 [P] [US1] Add desktop/mobile shell layout tests for fixed header, drawer collapse, and single-column fallback in Frontend/tests/unit/layouts/MobileLayout.test.tsx
- [X] T018 [P] [US1] Add integration coverage for active-project switching and module rebinding in Frontend/tests/integration/features/dashboard/OwnerDashboardFlow.test.ts
- [X] T019 [P] [US1] Add owner dashboard E2E coverage for desktop and 375x812 mobile rendering; include assertion that each primary nav destination (进度跟踪, 合同管理, etc.) is reachable within 2 interactions from the dashboard (SC-001) in Frontend/tests/e2e/owner-dashboard.spec.ts
- [X] T020 [P] [US1] Implement active-project switcher component and owner nav context binding in Frontend/src/features/dashboard/components/ProjectSwitcher.tsx
- [X] T021 [US1] Implement owner dashboard page composition with fixed shell regions and footer content in Frontend/src/features/dashboard/OwnerDashboardPage.tsx
- [X] T022 [P] [US1] Implement project risk banner with critical, neutral, loading-skeleton, and empty states in Frontend/src/features/dashboard/components/RiskBanner.tsx
- [X] T023 [P] [US1] Implement gantt progress summary card with on-track and delayed states in Frontend/src/features/progress/components/ProgressStatusCard.tsx
- [X] T024 [P] [US1] Implement budget status card with unlocked, locked, and placeholder states in Frontend/src/features/budget/components/BudgetStatusCard.tsx
- [X] T025 [US1] Wire owner dashboard shell, project switching, and footer content into the route tree in Frontend/src/routes/index.tsx

**Checkpoint**: User Story 1 is a usable MVP and should be independently demonstrable.

---

## Phase 4: User Story 2 - Owner Accesses Quick Tools from the Dashboard (Priority: P2)

**Goal**: Add the five-entry quick-tools row with project-bound actions and budget-lock/evidence-export behavior.

**Independent Test**: Render the quick-tools row in the owner dashboard, verify all five shortcuts appear, and confirm each action respects active project context and lock-state behavior without requiring contractor or chatbot behavior.

- [X] T026 [P] [US2] Add quick-tools unit coverage for five-entry rendering and enabled/locked action states in Frontend/tests/unit/features/dashboard/QuickToolsBar.test.tsx
- [X] T027 [P] [US2] Add integration coverage for project-bound quick-tool action rebinding in Frontend/tests/integration/features/dashboard/QuickToolsFlow.test.tsx
- [X] T028 [P] [US2] Add quick-tools E2E coverage for desktop and mobile action launch paths in Frontend/tests/e2e/quick-tools.spec.ts
- [X] T029 [P] [US2] Expand owner fixture definitions for floor plan, budget lock, AI acceptance, contract generation, and evidence export actions in Frontend/src/features/dashboard/ownerFixtures.ts
- [X] T030 [US2] Implement the five-entry quick-tools bar with locked-state affordances in Frontend/src/features/dashboard/components/QuickToolsBar.tsx
- [X] T031 [P] [US2] Implement project-bound quick-tool action panel flows in Frontend/src/features/dashboard/components/QuickToolActionPanel.tsx
- [X] T032 [P] [US2] Implement budget-lock and evidence-export action surfaces in Frontend/src/features/budget/components/BudgetTable.mobile.tsx and Frontend/src/features/evidence/EvidencePage.tsx
- [X] T033 [US2] Bind quick-tool routing and policy-aware action resolution in Frontend/src/features/access-control/actionResolver.ts and Frontend/src/routes/index.tsx

**Checkpoint**: User Story 2 is independently functional from the dashboard shell alone.

---

## Phase 5: User Story 3 - Owner Views Contractor Info and Uses the Chatbot (Priority: P3)

**Goal**: Add contractor verification visibility and a floating chatbot with overlay and outage fallback behavior.

**Independent Test**: Open the dashboard, verify contractor BR states render correctly, and confirm the chatbot opens as an overlay, preserves scroll context, and degrades to a disabled state with fallback support link during outage simulation.

- [X] T034 [P] [US3] Add contractor card unit coverage for valid, expiring, expired, and unverified BR states in Frontend/tests/unit/features/dashboard/ContractorInfoCard.test.tsx
- [X] T035 [P] [US3] Add chatbot overlay unit coverage for open, close, disabled, and fallback-link states in Frontend/tests/unit/features/dashboard/ChatbotPanel.test.tsx
- [X] T036 [P] [US3] Add E2E coverage for contractor visibility and chatbot overlay/outage fallback in Frontend/tests/e2e/chatbot-support.spec.ts
- [X] T037 [P] [US3] Implement contractor info card with BR-certified and warning variants in Frontend/src/features/dashboard/components/ContractorInfoCard.tsx
- [X] T038 [US3] Integrate contractor info card into the owner dashboard layout in Frontend/src/features/dashboard/OwnerDashboardPage.tsx
- [X] T039 [P] [US3] Implement floating chatbot trigger, overlay panel, and disabled outage state in Frontend/src/features/dashboard/components/ChatbotMobilePanel.tsx and Frontend/src/components/MobileModal.tsx
- [X] T040 [US3] Add chatbot service status fixtures, outage message handling, and support-link routing in Frontend/src/features/dashboard/ownerFixtures.ts and Frontend/src/routes/index.tsx

**Checkpoint**: User Story 3 is independently reviewable on top of the shared owner shell.

---

## Phase 6: User Story 4 - Role Visibility Rules Hide Business-Sensitive Controls (Priority: P4)

**Goal**: Enforce personal-scope owner visibility rules, explicit forbidden behavior, and enabled owner actions where permitted.

**Independent Test**: Render the owner portal in personal scope, verify restricted surfaces remain hidden, direct disallowed URLs resolve to forbidden state, and owner-approved actions remain interactive while locked items remain non-interactive.

- [X] T041 [P] [US4] Add owner-scope visibility and allowed-action unit coverage in Frontend/tests/unit/features/access-control/actionResolver.test.ts
- [X] T042 [P] [US4] Add contract assertions for hidden navigation, forbidden direct-route responses, and allowed owner controls in Frontend/tests/integration/contracts/roleVisibility.contract.test.ts and Frontend/tests/integration/contracts/lockState.contract.test.ts
- [X] T043 [P] [US4] Add E2E coverage for hidden navigation and forbidden-route outcomes in Frontend/tests/e2e/owner-access-policy.spec.ts
- [X] T044 [P] [US4] Extend owner navigation policy to hide contractor-management surfaces everywhere in Frontend/src/features/access-control/policyEngine.ts and Frontend/src/components/RoleNavigation.tsx
- [X] T045 [US4] Implement explicit owner-enabled Edit Budget and Sign Contract affordances with locked-state fallback in Frontend/src/features/budget/components/BudgetStatusCard.tsx and Frontend/src/features/dashboard/components/QuickToolActionPanel.tsx
- [X] T046 [US4] Finalize explicit forbidden-state return flows and compliance footer rendering in Frontend/src/features/access-control/ForbiddenPage.tsx and Frontend/src/layouts/PortalLayout.tsx

**Checkpoint**: User Story 4 is independently testable as a policy and compliance overlay on the owner portal.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Finalize localization persistence, accessibility verification, performance checks, and validation guidance across all stories.

- [X] T047 [P] Add locale override persistence across navbar, sidebar, module labels, and footer copy in Frontend/src/app/store.tsx and Frontend/src/i18n/messages.ts
- [X] T048 [P] Add chatbot fallback contract coverage for degraded and unavailable states in Frontend/tests/integration/contracts/chatbotFallback.contract.test.ts
- [X] T049 [P] Add WCAG 2.1 AA keyboard, focus, and contrast validation across shell interactions in Frontend/tests/unit/layouts/MobileLayout.test.tsx and Frontend/src/styles/accessibility.mobile.css
- [X] T050 [P] Add performance and reliability validation for dashboard load and chatbot availability targets in Frontend/tests/performance/dashboard-load.perf.test.ts and Frontend/tests/performance/availability-slo.test.ts
- [X] T051 Update MVP validation steps and acceptance evidence checklist in specs/002-portal-layout-structure/quickstart.md
- [X] T052 Run the full MVP validation workflow defined in Frontend/package.json

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 (Setup): no dependencies.
- Phase 2 (Foundational): depends on Phase 1 completion and blocks all user stories.
- Phase 3 (US1): depends on Phase 2 completion.
- Phase 4 (US2): depends on Phase 2 completion and reuses the shared shell and active-project state.
- Phase 5 (US3): depends on Phase 2 completion and reuses the shared shell and owner fixtures.
- Phase 6 (US4): depends on Phase 2 completion and overlays policy behavior on shared owner surfaces.
- Phase 7 (Polish): depends on target user stories being complete.

### User Story Dependencies

- US1 (P1): primary MVP slice; no dependency on other user stories.
- US2 (P2): depends on foundational shell/state only; independently testable after Phase 2.
- US3 (P3): depends on foundational shell/state only; independently testable after Phase 2.
- US4 (P4): depends on foundational policy/state only; independently testable after Phase 2.

### Within Each User Story

- Tests should be written before implementation and fail before the corresponding code change.
- Fixtures and data-state wiring should land before final UI integration.
- Shared components should be completed before route or policy binding.
- Story-level E2E validation should complete before moving to the next priority.

## Parallel Execution Examples

### Foundation Phase

- T007, T008, T009, T010, T011, T013, T014, and T015 can run in parallel after T005 and T006.

### User Story 1

- T016, T017, T018, and T019 can run in parallel.
- T020, T022, T023, and T024 can run in parallel before T021 and T025 complete final composition.

### User Story 2

- T026, T027, and T028 can run in parallel.
- T029, T030, T031, and T032 can run in parallel before T033 binds final routing and policy behavior.

### User Story 3

- T034, T035, and T036 can run in parallel.
- T037 and T039 can run in parallel before T038 and T040 complete dashboard and routing integration.

### User Story 4

- T041, T042, and T043 can run in parallel.
- T044, T045, and T046 can run in parallel because they target policy, action, and layout/forbidden files separately.

## Implementation Strategy

### MVP First (US1 Only)

1. Complete Phase 1 (Setup).
2. Complete Phase 2 (Foundational).
3. Complete Phase 3 (US1).
4. Validate US1 independently on desktop and mobile.
5. Demo the owner dashboard shell as MVP.

### Incremental Delivery

1. Complete Setup + Foundational.
2. Deliver US1 and validate independently.
3. Deliver US2 and validate quick-tool behaviors independently.
4. Deliver US3 and validate contractor/chatbot behaviors independently.
5. Deliver US4 and validate policy/visibility behavior independently.
6. Complete Phase 7 polish, accessibility, performance, and validation workflow.

### Team Parallelization

1. One group completes Phase 1 and Phase 2.
2. After Phase 2 is complete:
	- Track A: US1 (T016-T025)
	- Track B: US2 (T026-T033)
	- Track C: US3 (T034-T040)
	- Track D: US4 (T041-T046)
3. Rejoin for Phase 7 cross-cutting validation (T047-T052).

---

## Task Summary & Delivery Notes

### Task Count Breakdown

| Phase | Tasks | Count |
|-------|-------|-------|
| Phase 1: Setup | T001-T004 | 4 |
| Phase 2: Foundational | T005-T015 | 11 |
| Phase 3: US1 | T016-T025 | 10 |
| Phase 4: US2 | T026-T033 | 8 |
| Phase 5: US3 | T034-T040 | 7 |
| Phase 6: US4 | T041-T046 | 6 |
| Phase 7: Polish | T047-T052 | 6 |
| **TOTAL** | **T001-T052** | **52** |

### Independent Test Criteria by Story

- US1: Verify fixed shell, footer, risk/gantt/budget cards, and active-project rebinding on desktop and mobile.
- US2: Verify all five quick tools render and resolve project-bound actions without full-page layout loss.
- US3: Verify contractor BR state rendering and chatbot overlay/outage fallback without context loss.
- US4: Verify hidden owner-disallowed surfaces, explicit forbidden deep-link behavior, and enabled owner controls where permitted.

### Suggested MVP Scope

- MVP: Phase 1 + Phase 2 + Phase 3 (US1)
- Post-MVP increments: US2, then US3, then US4, followed by Phase 7 hardening.

### Format Validation

- All tasks use the required checklist format: `- [ ] T### [P?] [US?] Description with file path`.
- Setup, foundational, and polish tasks intentionally omit story labels.
- Every user story task includes a `[US#]` label.
- All task descriptions include concrete file paths.

### Validation Gate

- Do not mark the feature complete until T052 passes and the quickstart validation checklist in specs/002-portal-layout-structure/quickstart.md is satisfied.