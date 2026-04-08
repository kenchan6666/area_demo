# Tasks: Portal-Wide Internationalization Coverage

**Input**: Design documents from `/specs/009-all-pages-i18n/`  
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/frontend-localization-contracts.md`, `quickstart.md`

**Tests**: Included. This feature defines measurable success criteria, contract-conformance requirements, and constitution-mandated validation evidence, so unit, integration, and validation tasks are required.

**Organization**: Tasks are grouped by user story so each story can be implemented, tested, and demonstrated independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the documentation and localization scaffolds needed for the rollout.

- [x] T001 Create localization validation evidence checklist in `specs/009-all-pages-i18n/checklists/validation-evidence.md`
- [x] T002 Create route/component coverage matrix scaffold in `specs/009-all-pages-i18n/checklists/coverage-matrix.md`
- [x] T003 [P] Create translation sign-off checklist scaffold in `specs/009-all-pages-i18n/checklists/translation-signoff.md`
- [x] T004 [P] Create centralized feature catalog scaffold in `Frontend/src/i18n/featureCatalog.ts`
- [x] T005 [P] Create compliance-sensitive copy inventory scaffold in `Frontend/src/i18n/complianceInventory.ts`
- [x] T006 [P] Create fallback defect signal helper scaffold in `Frontend/src/i18n/defects.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the locale policy, shared catalogs, coverage controls, and contract validation that all user stories depend on.

**⚠️ CRITICAL**: No user story work should begin until this phase is complete.

- [x] T007 Extend locale metadata and coercion helpers in `Frontend/src/i18n/policy.ts` and `Frontend/src/types/domain.ts`
- [x] T008 [P] Normalize locale persistence and setter behavior in `Frontend/src/app/store.tsx`
- [x] T009 [P] Expand base shell message keys and typed resolver coverage in `Frontend/src/i18n/messages.ts`
- [x] T010 [P] Implement centralized non-legal feature-domain catalog contracts in `Frontend/src/i18n/featureCatalog.ts`
- [x] T011 [P] Implement centralized compliance-sensitive zh-HK inventory in `Frontend/src/i18n/complianceInventory.ts`
- [x] T012 [P] Implement fallback defect recording utilities for missing keys in `Frontend/src/i18n/defects.ts`
- [x] T013 Wire locale configuration and selector-ready helpers into `Frontend/src/i18n/policy.ts` and `Frontend/src/app/store.tsx`
- [x] T014 Create route/component localization coverage inventory entries in `specs/009-all-pages-i18n/checklists/coverage-matrix.md`
- [x] T015 Create release review sign-off structure for human-approved translations in `specs/009-all-pages-i18n/checklists/translation-signoff.md`
- [x] T016 [P] Extend locale policy unit tests for invalid locale fallback and legal-lock behavior in `Frontend/tests/unit/i18n/policy.test.ts`
- [x] T017 [P] Extend contract-level localization tests for selector labels and resolver outputs in `Frontend/tests/integration/contracts/localization.contract.test.ts`
- [x] T018 [P] Add message coverage regression tests for required locale sets in `Frontend/tests/unit/i18n/messagesCoverage.test.ts`

**Checkpoint**: Foundation complete. User story delivery can now begin in parallel.

---

## Phase 3: User Story 1 - Switch Portal Language Across All Screens (Priority: P1) 🎯 MVP

**Goal**: Let the owner switch among `zh-HK`, `en`, and `zh-CN` once and see all owner-facing shell and routed pages update consistently.

**Independent Test**: Change locale from the profile/settings surface, navigate through all owner-facing routes, refresh the browser, and verify the chosen locale persists and stays consistent across shell and page content.

### Tests for User Story 1

- [x] T019 [P] [US1] Add owner locale-switch journey test across routed pages in `Frontend/tests/integration/i18n/ownerLocaleJourney.test.tsx`
- [x] T020 [P] [US1] Add locale persistence and same-page context retention test in `Frontend/tests/integration/i18n/localePersistence.test.tsx`

### Implementation for User Story 1

- [x] T021 [US1] Add the locale selector with invariant labels (`繁`, `EN`, `简`) to `Frontend/src/features/profile-center/ProfileCenterPage.tsx`
- [x] T022 [P] [US1] Localize shared shell and navigation labels in `Frontend/src/i18n/messages.ts`, `Frontend/src/components/RoleNavigation.tsx`, and `Frontend/src/routes/index.tsx`
- [x] T023 [P] [US1] Localize dashboard route content in `Frontend/src/features/dashboard/OwnerDashboardPage.tsx` and `Frontend/src/features/dashboard/ownerFixtures.ts`
- [x] T024 [P] [US1] Localize area-calculation and budget route entry content in `Frontend/src/features/area-calculation/AreaCalculationPage.tsx` and `Frontend/src/features/budget/BudgetQuotePage.tsx`
- [x] T025 [P] [US1] Localize progress and contract-management route entry content in `Frontend/src/features/progress/ProgressTrackingPage.tsx` and `Frontend/src/features/contract-management/ContractManagementPage.tsx`
- [x] T026 [P] [US1] Localize acceptance, payments, and evidence route entry content in `Frontend/src/features/acceptance-center/AcceptanceCenterPage.tsx`, `Frontend/src/features/payments/PaymentsPage.tsx`, and `Frontend/src/features/evidence/EvidencePage.tsx`
- [x] T027 [US1] Localize profile, verification, and support route entry content in `Frontend/src/features/profile-center/ProfileCenterPage.tsx`, `Frontend/src/features/profile-center/VerificationCenterPage.tsx`, and `Frontend/src/routes/index.tsx`
- [x] T028 [US1] Ensure route transitions and page reloads preserve the active locale in `Frontend/src/app/store.tsx` and `Frontend/src/routes/index.tsx`

**Checkpoint**: User Story 1 delivers a working owner-facing language switcher and cross-page locale consistency.

---

## Phase 4: User Story 2 - Receive Complete Localized Guidance During Tasks (Priority: P2)

**Goal**: Localize workflow instructions, forms, state messages, alerts, and helper text so users can complete renovation tasks in their selected language without mixed-language fragments.

**Independent Test**: Open representative budget, progress, payments, acceptance, evidence, and profile flows in each supported locale and verify form labels, validation guidance, empty states, banners, and error/success messages are localized.

### Tests for User Story 2

- [x] T029 [P] [US2] Add localized task-guidance state test coverage in `Frontend/tests/integration/i18n/taskGuidanceStates.test.tsx`
- [x] T030 [P] [US2] Add regression tests for feature catalogs and derived labels in `Frontend/tests/unit/i18n/messagesCoverage.test.ts`

### Implementation for User Story 2

- [x] T031 [P] [US2] Extract budget labels, room-type text, and summaries into `Frontend/src/i18n/featureCatalog.ts` and `Frontend/src/features/budget/BudgetQuotePage.tsx`
- [x] T032 [P] [US2] Extract progress filters, statuses, and helper text into `Frontend/src/i18n/featureCatalog.ts` and `Frontend/src/features/progress/ProgressTrackingPage.tsx`
- [x] T033 [P] [US2] Extract acceptance and payments warning/empty/loading text into `Frontend/src/i18n/featureCatalog.ts`, `Frontend/src/features/acceptance-center/AcceptanceCenterPage.tsx`, and `Frontend/src/features/payments/PaymentsPage.tsx`
- [x] T034 [P] [US2] Extract evidence and profile form labels/messages into `Frontend/src/i18n/featureCatalog.ts`, `Frontend/src/features/evidence/EvidencePage.tsx`, and `Frontend/src/features/profile-center/ProfileCenterPage.tsx`
- [x] T035 [P] [US2] Localize reusable shared components and mobile surfaces in `Frontend/src/components/MobileModal.tsx`, `Frontend/src/components/MobileTabNav.tsx`, and `Frontend/src/components/QuickToolsRail.tsx`
- [x] T036 [US2] Normalize loading, empty, warning, success, and error copy across owner routes in `Frontend/src/routes/index.tsx` and the owner-facing feature pages listed in `specs/009-all-pages-i18n/quickstart.md`
- [x] T037 [US2] Convert hardcoded fixture-driven owner display text to locale-aware values in `Frontend/src/features/dashboard/ownerFixtures.ts` and `Frontend/src/features/payments/mock/*.ts`
- [x] T038 [US2] Ensure same-page locale changes re-render visible workflow guidance correctly in `Frontend/src/app/store.tsx` and `Frontend/src/i18n/featureCatalog.ts`

**Checkpoint**: User Story 2 delivers localized task completion guidance and state messaging across owner workflows.

---

## Phase 5: User Story 3 - Preserve Regulatory Language Rules While Localizing the Portal (Priority: P3)

**Goal**: Keep compliance-sensitive copy locked to `zh-HK`, provide deterministic `zh-HK` fallback for missing non-legal keys, and maintain traceable governance for release sign-off.

**Independent Test**: Switch locale on screens containing both general UI and compliance-sensitive wording, simulate a missing non-legal key, and verify the UI uses zh-HK fallback while compliance text remains locked to the centralized zh-HK inventory.

### Tests for User Story 3

- [x] T039 [P] [US3] Add compliance-inventory and zh-HK-lock unit tests in `Frontend/tests/unit/i18n/complianceInventory.test.ts`
- [x] T040 [P] [US3] Add fallback defect-signal integration test in `Frontend/tests/integration/i18n/fallbackDefectSignal.test.tsx`

### Implementation for User Story 3

- [x] T041 [P] [US3] Populate and version the centralized compliance-sensitive copy inventory in `Frontend/src/i18n/complianceInventory.ts`
- [x] T042 [P] [US3] Refactor legal/compliance surfaces to resolve through the centralized inventory in `Frontend/src/i18n/messages.ts` and `Frontend/src/features/contract-management/ContractManagementPage.tsx`
- [x] T043 [P] [US3] Implement zh-HK fallback event emission and triage metadata in `Frontend/src/i18n/defects.ts` and `Frontend/src/i18n/policy.ts`
- [x] T044 [US3] Enforce release-readiness rules for untranslated or unreviewed non-legal keys in `Frontend/src/i18n/featureCatalog.ts` and `Frontend/tests/unit/i18n/messagesCoverage.test.ts`
- [x] T045 [US3] Link each compliance-sensitive key to its rendered surface in `specs/009-all-pages-i18n/checklists/coverage-matrix.md`
- [x] T046 [US3] Record human-review ownership and approval status for release strings in `specs/009-all-pages-i18n/checklists/translation-signoff.md`

**Checkpoint**: User Story 3 preserves legal/compliance language rules while making fallback and review governance auditable.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Finalize validation evidence, performance checks, and release-readiness documentation across all stories.

- [x] T047 [P] Add locale-switch performance budget test in `Frontend/tests/performance/i18n/localeSwitch.performance.test.ts`
- [x] T048 [P] Record route-by-route manual validation evidence and fallback checks in `specs/009-all-pages-i18n/checklists/validation-evidence.md`
- [x] T049 [P] Record contract parity and compliance inventory audit results in `specs/009-all-pages-i18n/checklists/translation-signoff.md`
- [x] T050 Run and capture full frontend validation outputs in `specs/009-all-pages-i18n/checklists/validation-evidence.md`
- [x] T051 Update verified runbook notes and implementation observations in `specs/009-all-pages-i18n/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1: Setup** — no dependencies; starts immediately.
- **Phase 2: Foundational** — depends on Phase 1 and blocks all user stories.
- **Phase 3: User Story 1 (P1)** — depends on Phase 2 and forms the MVP slice.
- **Phase 4: User Story 2 (P2)** — depends on Phase 2 and can proceed after or alongside US1 once the shared locale layer is stable.
- **Phase 5: User Story 3 (P3)** — depends on Phase 2 and on the existence of the shared catalogs from US1/US2.
- **Phase 6: Polish** — depends on completion of the desired story phases.

### User Story Dependencies

- **US1 (P1)**: Can begin as soon as foundational locale policy and selector infrastructure is complete.
- **US2 (P2)**: Depends on the shared catalogs and route-level locale switching established in US1, but remains independently testable.
- **US3 (P3)**: Depends on the presence of translatable and compliance-sensitive content, but remains independently testable with targeted policy and fallback scenarios.

### Within Each User Story

- Tests should be written and verified before or alongside implementation tasks.
- Catalog and policy changes should land before page/component migration.
- Route/page localization should complete before final story verification.
- Each story is complete only when its independent test criteria pass.

### Parallel Opportunities

- Setup tasks `T003`–`T006` can run in parallel.
- Foundational tasks `T008`–`T012` and `T016`–`T018` can run in parallel.
- US1 page-localization tasks `T022`–`T026` can run in parallel across different feature files.
- US2 extraction tasks `T031`–`T035` can run in parallel by feature domain.
- US3 governance tasks `T041`–`T043` can run in parallel with audit-document tasks `T045`–`T046`.
- Polish tasks `T047`–`T051` can run in parallel after implementation stabilizes.

---

## Parallel Example: User Story 1

```bash
Task: "T019 [US1] Add owner locale-switch journey test in Frontend/tests/integration/i18n/ownerLocaleJourney.test.tsx"
Task: "T022 [US1] Localize shared shell and navigation labels in Frontend/src/i18n/messages.ts, Frontend/src/components/RoleNavigation.tsx, and Frontend/src/routes/index.tsx"
Task: "T023 [US1] Localize dashboard route content in Frontend/src/features/dashboard/OwnerDashboardPage.tsx and Frontend/src/features/dashboard/ownerFixtures.ts"
Task: "T024 [US1] Localize area-calculation and budget route entry content in Frontend/src/features/area-calculation/AreaCalculationPage.tsx and Frontend/src/features/budget/BudgetQuotePage.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "T029 [US2] Add localized task-guidance state tests in Frontend/tests/integration/i18n/taskGuidanceStates.test.tsx"
Task: "T031 [US2] Extract budget labels and summaries into Frontend/src/i18n/featureCatalog.ts and Frontend/src/features/budget/BudgetQuotePage.tsx"
Task: "T032 [US2] Extract progress text into Frontend/src/i18n/featureCatalog.ts and Frontend/src/features/progress/ProgressTrackingPage.tsx"
Task: "T035 [US2] Localize reusable shared components in Frontend/src/components/MobileModal.tsx, Frontend/src/components/MobileTabNav.tsx, and Frontend/src/components/QuickToolsRail.tsx"
```

## Parallel Example: User Story 3

```bash
Task: "T039 [US3] Add compliance-inventory unit tests in Frontend/tests/unit/i18n/complianceInventory.test.ts"
Task: "T041 [US3] Populate compliance-sensitive copy inventory in Frontend/src/i18n/complianceInventory.ts"
Task: "T043 [US3] Implement fallback event emission in Frontend/src/i18n/defects.ts and Frontend/src/i18n/policy.ts"
Task: "T046 [US3] Record human-review approvals in specs/009-all-pages-i18n/checklists/translation-signoff.md"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational locale infrastructure.
3. Complete Phase 3: User Story 1.
4. Validate cross-page switching and locale persistence before expanding scope.

### Incremental Delivery

1. Deliver shared locale policy, inventory, and tests.
2. Deliver US1 for route-wide switching and persistence.
3. Deliver US2 for deep workflow/task text localization.
4. Deliver US3 for compliance-copy governance, fallback behavior, and sign-off controls.
5. Finish with validation evidence and performance confirmation.

### Parallel Team Strategy

1. One engineer owns foundational locale policy/catalog infrastructure.
2. After Phase 2:
   - Engineer A: shell + route localization (US1)
   - Engineer B: workflow/task-state localization (US2)
   - Engineer C: compliance inventory, fallback, and sign-off governance (US3)
3. Rejoin for validation evidence, performance checks, and release review.

---

## Notes

- All tasks follow the required checklist format: checkbox, task ID, optional `[P]`, optional `[USx]`, and explicit file paths.
- `[P]` marks tasks that can safely run in parallel because they target separate files or independent documentation.
- Tests are included because the spec and constitution require measurable validation evidence.
- The suggested MVP scope is **User Story 1** only: locale switching, persistence, and owner-route coverage.