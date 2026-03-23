# Tasks: Web Portal Layout - Full Layout Structure (MVP)

**Input**: Design documents from `/specs/005-portal-layout-structure/`
**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Automated tests are required by the implementation plan and constitution. Include unit, integration, E2E, and performance validation tasks where they anchor a story or cross-cutting requirement.

**Organization**: Tasks are grouped by user story so each story remains independently implementable and testable after the foundational phase.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prepare the existing Frontend app for the owner-layout MVP without changing runtime behavior yet.

- [X] T001 Align owner layout route skeleton and feature entry points in Frontend/src/routes/index.tsx
- [X] T002 Create owner layout fixture scaffolding for projects, navbar links, sidebar links, and module placeholders in Frontend/src/features/dashboard/ownerFixtures.ts
- [X] T003 [P] Define portal layout design tokens for navbar height, sidebar width, grid spacing, and locked-state colors in Frontend/src/styles/tokens.css
- [X] T004 [P] Add base owner-layout accessibility and responsive shell styles in Frontend/src/styles/accessibility.mobile.css

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build shared state, policy, localization, and shell infrastructure required by every user story.

**CRITICAL**: No user story work should begin until this phase is complete.

- [X] T005 Extend owner-session, active-project, chatbot-status, and navigation domain types in Frontend/src/types/domain.ts
- [X] T006 Implement active project and locale preference state management in Frontend/src/app/store.tsx
- [X] T007 [P] Implement zh-HK default locale policy and override-aware message resolution in Frontend/src/i18n/policy.ts and Frontend/src/i18n/messages.ts
- [X] T008 [P] Implement owner hidden-vs-forbidden route policy evaluation in Frontend/src/features/access-control/policyEngine.ts and Frontend/src/features/access-control/routeGuard.tsx
- [X] T009 [P] Implement explicit forbidden-page reason handling for policy-denied deep links in Frontend/src/features/access-control/ForbiddenPage.tsx and Frontend/src/features/access-control/forbiddenReasons.ts
- [X] T010 [P] Implement reusable fixed navbar/sidebar/footer portal shell with mobile drawer behavior in Frontend/src/layouts/PortalLayout.mobile.tsx and Frontend/src/components/MobileTabNav.tsx
- [X] T011 Implement dashboard telemetry hooks and chatbot status/outage state helpers in Frontend/src/services/performanceTelemetry.ts and Frontend/src/services/sessionTimeoutFlow.ts
- [X] T012 [P] Add foundational unit coverage for locale policy and forbidden-route behavior in Frontend/tests/unit/i18n/policy.test.ts and Frontend/tests/unit/features/access-control/routeGuard.test.tsx
- [X] T013 [P] Add foundational contract coverage for owner navigation visibility and route denial outcomes in Frontend/tests/integration/contracts/roleVisibility.contract.test.ts and Frontend/tests/integration/contracts/roleScopeVisibility.contract.test.ts

**Checkpoint**: Foundation complete. User stories can now be implemented and validated independently.

---

## Phase 3: User Story 1 - Owner Views Project Dashboard at a Glance (Priority: P1) 🎯 MVP

**Goal**: Deliver the fixed owner portal shell with top navbar, sidebar, dashboard cards, footer, and active-project switching.

**Independent Test**: Load the owner portal on desktop and mobile, verify the fixed navbar/sidebar/footer structure, active-project switching, and risk/progress/budget cards render correctly without relying on quick-tool or chatbot behavior.

### Tests for User Story 1

- [ ] T014 [P] [US1] Add owner dashboard shell rendering tests in Frontend/tests/unit/features/dashboard/OwnerDashboard.test.ts
- [ ] T015 [P] [US1] Add mobile shell and layout-mode tests in Frontend/tests/unit/layouts/MobileLayout.test.tsx
- [ ] T016 [P] [US1] Add active-project rebinding integration coverage in Frontend/tests/integration/features/dashboard/OwnerDashboardFlow.test.ts
- [ ] T017 [P] [US1] Add owner dashboard desktop/mobile E2E coverage in Frontend/tests/e2e/owner-dashboard.spec.ts

### Implementation for User Story 1

- [ ] T018 [P] [US1] Create active-project switcher component in Frontend/src/features/dashboard/components/ProjectSwitcher.tsx
- [ ] T019 [US1] Implement fixed top navbar, personal-scope sidebar, and footer composition in Frontend/src/features/dashboard/OwnerDashboardPage.tsx and Frontend/src/components/RoleNavigation.tsx
- [ ] T020 [P] [US1] Implement risk banner and gantt snapshot cards for project-at-a-glance state in Frontend/src/features/dashboard/components/RiskBanner.tsx and Frontend/src/features/progress/components/ProgressStatusCard.tsx
- [ ] T021 [P] [US1] Implement locked/editable budget status card semantics in Frontend/src/features/budget/components/BudgetStatusCard.tsx
- [ ] T022 [US1] Wire owner dashboard shell, active-project switching, and footer content into the route tree in Frontend/src/routes/index.tsx

**Checkpoint**: User Story 1 is a usable MVP and should be independently demonstrable.

---

## Phase 4: User Story 2 - Owner Accesses Quick Tools from the Dashboard (Priority: P2)

**Goal**: Add the five-entry quick-tools row with project-bound actions and locked-state handling.

**Independent Test**: Render the dashboard quick-tools row, verify all five shortcuts appear, and confirm each action respects active project context and lock-policy behavior without requiring contractor-card or chatbot validation.

### Tests for User Story 2

- [ ] T023 [P] [US2] Add quick-tools unit coverage for five-entry rendering and action-state behavior in Frontend/tests/unit/features/dashboard/QuickToolsRail.test.tsx
- [ ] T024 [P] [US2] Add quick-tools integration coverage for project-bound action rebinding in Frontend/tests/integration/features/dashboard/QuickToolsFlow.test.tsx
- [ ] T025 [P] [US2] Add quick-tools E2E coverage for desktop and mobile launch paths in Frontend/tests/e2e/quick-tools.spec.ts

### Implementation for User Story 2

- [ ] T026 [P] [US2] Expand quick-tool fixture definitions for floor plan, budget lock, AI acceptance, contract generation, and evidence export in Frontend/src/features/dashboard/ownerFixtures.ts
- [ ] T027 [US2] Implement the five-entry quick-tools rail with enabled/locked affordances in Frontend/src/components/QuickToolsRail.tsx
- [ ] T028 [P] [US2] Create project-bound quick-tool action panel flows in Frontend/src/features/dashboard/components/QuickToolActionPanel.tsx
- [ ] T029 [P] [US2] Implement budget-lock and evidence-export quick-tool surfaces in Frontend/src/features/budget/components/BudgetTable.mobile.tsx and Frontend/src/features/evidence/EvidencePage.tsx
- [ ] T030 [US2] Bind quick-tool routing and policy-aware action resolution in Frontend/src/features/access-control/actionResolver.ts and Frontend/src/routes/index.tsx

**Checkpoint**: User Story 2 is independently functional and can be validated from the dashboard shell alone.

---

## Phase 5: User Story 3 - Owner Views Contractor Info and Uses the Chatbot (Priority: P3)

**Goal**: Add contractor verification visibility and a floating chatbot with outage fallback that preserves dashboard context.

**Independent Test**: Open the owner dashboard, verify contractor BR status states render correctly, and confirm the chatbot opens as an overlay and degrades to a disabled/fallback state during simulated outage.

### Tests for User Story 3

- [ ] T031 [P] [US3] Add contractor card unit coverage for valid and warning BR states in Frontend/tests/unit/features/dashboard/ContractorInfoCard.test.tsx
- [ ] T032 [P] [US3] Add chatbot panel unit coverage for overlay, disabled, and fallback-link states in Frontend/tests/unit/features/dashboard/ChatbotPanel.test.tsx
- [ ] T033 [P] [US3] Add chatbot and contractor-card E2E coverage in Frontend/tests/e2e/chatbot-support.spec.ts

### Implementation for User Story 3

- [ ] T034 [P] [US3] Create contractor info card with BR-certified and warning variants in Frontend/src/features/dashboard/components/ContractorInfoCard.tsx
- [ ] T035 [US3] Integrate contractor info card into the owner dashboard content layout in Frontend/src/features/dashboard/OwnerDashboardPage.tsx
- [ ] T036 [P] [US3] Implement floating chatbot trigger, overlay behavior, and outage fallback presentation in Frontend/src/features/dashboard/components/ChatbotMobilePanel.tsx and Frontend/src/components/MobileModal.tsx
- [ ] T037 [US3] Add chatbot service status fixture data and support-link routing in Frontend/src/features/dashboard/ownerFixtures.ts and Frontend/src/routes/index.tsx

**Checkpoint**: User Story 3 is independently reviewable on top of the shared owner shell.

---

## Phase 6: User Story 4 - Role Visibility Rules Hide Business-Sensitive Controls (Priority: P4)

**Goal**: Enforce personal-scope owner visibility rules, explicit forbidden behavior, and enabled owner actions where permitted.

**Independent Test**: Render the owner portal in personal scope, verify restricted surfaces remain hidden, direct disallowed URLs resolve to forbidden state, and owner-approved actions remain enabled.

### Tests for User Story 4

- [ ] T038 [P] [US4] Add owner-scope visibility and allowed-action unit coverage in Frontend/tests/unit/features/access-control/actionResolver.test.ts
- [ ] T039 [P] [US4] Add owner policy contract assertions for hidden navigation and forbidden deep links in Frontend/tests/integration/contracts/roleVisibility.contract.test.ts
- [ ] T040 [P] [US4] Add E2E coverage for hidden navigation and forbidden-route outcomes in Frontend/tests/e2e/owner-access-policy.spec.ts

### Implementation for User Story 4

- [ ] T041 [P] [US4] Extend owner navigation policy to hide contractor-management surfaces in Frontend/src/features/access-control/policyEngine.ts and Frontend/src/components/RoleNavigation.tsx
- [ ] T042 [US4] Implement explicit owner-enabled Edit Budget and Sign Contract affordances with locked-state fallback in Frontend/src/features/budget/components/BudgetStatusCard.tsx and Frontend/src/features/dashboard/components/QuickToolActionPanel.tsx
- [ ] T043 [US4] Finalize explicit forbidden-state return flows and compliance footer rendering in Frontend/src/features/access-control/ForbiddenPage.tsx and Frontend/src/layouts/PortalLayout.mobile.tsx

**Checkpoint**: User Story 4 is independently testable as a policy and compliance overlay on the owner portal.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Finalize localization persistence, accessibility validation, performance checks, and operator validation guidance across all stories.

- [ ] T044 [P] Add locale override persistence and shared copy application across shell regions in Frontend/src/app/store.tsx and Frontend/src/i18n/messages.ts
- [ ] T045 [P] Add performance and reliability validation for dashboard load and chatbot outage targets in Frontend/tests/performance/dashboard-load.perf.test.ts and Frontend/tests/performance/availability-slo.test.ts
- [ ] T046 [P] Add WCAG 2.1 AA keyboard/focus/contrast validation coverage in Frontend/tests/unit/layouts/MobileLayout.test.tsx and Frontend/src/styles/accessibility.mobile.css
- [ ] T047 Update MVP validation steps and acceptance evidence checklist in specs/005-portal-layout-structure/quickstart.md
- [ ] T048 Run the full MVP validation workflow defined in Frontend/package.json

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1: Setup**: Can start immediately.
- **Phase 2: Foundational**: Depends on Phase 1 and blocks all story work.
- **Phase 3: US1**: Starts after Phase 2 completion.
- **Phase 4: US2**: Starts after Phase 2 completion and reuses the shared owner shell.
- **Phase 5: US3**: Starts after Phase 2 completion and reuses the shared owner shell.
- **Phase 6: US4**: Starts after Phase 2 completion and overlays policy behavior on shared owner surfaces.
- **Phase 7: Polish**: Starts after the target user stories are complete.

### User Story Dependencies

- **US1 (P1)**: Primary MVP slice; no dependency on other user stories.
- **US2 (P2)**: Depends on foundational shell/state only, not on US1-specific implementation details.
- **US3 (P3)**: Depends on foundational shell/state only, not on US2 or US4.
- **US4 (P4)**: Depends on foundational policy/state only and can be validated independently of US2/US3.

### Within Each User Story

- Tests should be written before feature implementation and fail before the corresponding code change.
- New data/fixtures before UI composition.
- Shared UI components before route wiring.
- Route and policy integration before E2E completion.

### Story Completion Order

Recommended completion order for MVP delivery:

1. **US1** - Dashboard shell and project-at-a-glance modules
2. **US2** - Quick-tools row and project-bound action entries
3. **US3** - Contractor info and chatbot overlay/fallback
4. **US4** - Policy hardening and forbidden/hidden behavior

---

## Parallel Opportunities

### Setup / Foundation

- T003 and T004 can run in parallel.
- T007, T008, T009, T010, T012, and T013 can run in parallel after T005 and T006.

### User Story 1

- T014, T015, T016, and T017 can run in parallel.
- T018, T020, and T021 can run in parallel after T019 begins stabilizing the shell contract.

### User Story 2

- T023, T024, and T025 can run in parallel.
- T026, T027, T028, and T029 can run in parallel before T030 binds final routing/policy behavior.

### User Story 3

- T031, T032, and T033 can run in parallel.
- T034 and T036 can run in parallel before T035 and T037 integrate them.

### User Story 4

- T038, T039, and T040 can run in parallel.
- T041, T042, and T043 can run in parallel because they target separate policy, action, and shell files.

---

## Parallel Example: User Story 1

```text
T014 [US1] Add owner dashboard shell rendering tests in Frontend/tests/unit/features/dashboard/OwnerDashboard.test.ts
T015 [US1] Add mobile shell and layout-mode tests in Frontend/tests/unit/layouts/MobileLayout.test.tsx
T016 [US1] Add active-project rebinding integration coverage in Frontend/tests/integration/features/dashboard/OwnerDashboardFlow.test.ts
T017 [US1] Add owner dashboard desktop/mobile E2E coverage in Frontend/tests/e2e/owner-dashboard.spec.ts
```

## Parallel Example: User Story 2

```text
T026 [US2] Expand quick-tool fixture definitions in Frontend/src/features/dashboard/ownerFixtures.ts
T027 [US2] Implement the five-entry quick-tools rail in Frontend/src/components/QuickToolsRail.tsx
T028 [US2] Create project-bound quick-tool action panel flows in Frontend/src/features/dashboard/components/QuickToolActionPanel.tsx
T029 [US2] Implement budget-lock and evidence-export quick-tool surfaces in Frontend/src/features/budget/components/BudgetTable.mobile.tsx and Frontend/src/features/evidence/EvidencePage.tsx
```

## Parallel Example: User Story 3

```text
T031 [US3] Add contractor card unit coverage in Frontend/tests/unit/features/dashboard/ContractorInfoCard.test.tsx
T032 [US3] Add chatbot panel unit coverage in Frontend/tests/unit/features/dashboard/ChatbotPanel.test.tsx
T034 [US3] Create contractor info card in Frontend/src/features/dashboard/components/ContractorInfoCard.tsx
T036 [US3] Implement floating chatbot trigger and outage fallback in Frontend/src/features/dashboard/components/ChatbotMobilePanel.tsx and Frontend/src/components/MobileModal.tsx
```

## Parallel Example: User Story 4

```text
T038 [US4] Add owner-scope visibility and allowed-action unit coverage in Frontend/tests/unit/features/access-control/actionResolver.test.ts
T041 [US4] Extend owner navigation policy in Frontend/src/features/access-control/policyEngine.ts and Frontend/src/components/RoleNavigation.tsx
T042 [US4] Implement explicit owner-enabled Edit Budget and Sign Contract affordances in Frontend/src/features/budget/components/BudgetStatusCard.tsx and Frontend/src/features/dashboard/components/QuickToolActionPanel.tsx
```

---

## Implementation Strategy

### MVP First

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3 (US1) and validate it independently.
3. Demo the owner dashboard shell as MVP.

### Incremental Delivery

1. Deliver US1 for the core dashboard shell.
2. Add US2 for actionable shortcuts.
3. Add US3 for contractor visibility and chatbot support.
4. Add US4 for policy hardening and compliance behavior.
5. Finish with Phase 7 cross-cutting validation.

### Validation Gate

Do not mark the feature complete until T048 passes and the quickstart validation checklist in `specs/005-portal-layout-structure/quickstart.md` is satisfied.