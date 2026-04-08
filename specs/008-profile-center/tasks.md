# Tasks: Unified Profile Center

**Input**: Design documents from `/specs/008-profile-center/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/frontend-mock-contracts.md, quickstart.md

**Tests**: Tests are included because the spec defines measurable outcomes, the constitution requires validation evidence, and this feature uses mock contracts that must remain backend-replaceable.

**Organization**: Tasks are grouped by user story so each story can be implemented and validated independently.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the feature entry points and planning validation scaffolding.

- [x] T001 Create initial feature page files in Frontend/src/features/profile-center/ProfileCenterPage.tsx, Frontend/src/features/profile-center/VerificationCenterPage.tsx, and Frontend/src/features/profile-center/AdminProfileConsolePage.tsx
- [x] T002 [P] Add profile-center route placeholders in Frontend/src/routes/index.tsx
- [x] T003 [P] Create validation evidence checklist scaffold in specs/008-profile-center/checklists/validation-evidence.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Build the shared contracts, fixtures, store, and policy infrastructure required by all user stories.

**⚠️ CRITICAL**: No user story work should begin until this phase is complete.

- [x] T004 Define domain types and enums in Frontend/src/features/profile-center/types/profileCenter.types.ts
- [x] T005 [P] Mirror documented mock interfaces in Frontend/src/features/profile-center/services/contracts.ts
- [x] T006 [P] Seed shared profile and role-extension fixtures in Frontend/src/features/profile-center/mock/profiles.fixture.ts
- [x] T007 [P] Seed verification, trust, admin-case, and audit fixtures in Frontend/src/features/profile-center/mock/verification.fixture.ts, Frontend/src/features/profile-center/mock/trust.fixture.ts, Frontend/src/features/profile-center/mock/adminCases.fixture.ts, and Frontend/src/features/profile-center/mock/audit.fixture.ts
- [x] T008 Implement shared feature store selectors and optimistic version helpers in Frontend/src/features/profile-center/state/profileCenterStore.ts
- [x] T009 Implement cross-story policy guards for escalation, retention, dual approval, and permission checks in Frontend/src/features/profile-center/services/policyGuards.ts
- [x] T010 Create contract consistency regression coverage in Frontend/tests/integration/profile-center/contractConsistency.test.ts

**Checkpoint**: Foundation ready. All user stories can now proceed independently.

---

## Phase 3: User Story 1 - Unified Profile Management for Any Role (Priority: P1) 🎯 MVP

**Goal**: Let a user manage shared identity data, role-specific profile extensions, linked records, completeness progress, and deletion lifecycle from one profile workspace.

**Independent Test**: Open a multi-role mock account, update shared and role-specific fields successfully, verify linked records and completeness updates, then submit a stale save and a deletion request to confirm conflict handling and soft-delete restrictions.

### Tests for User Story 1

- [x] T011 [P] [US1] Add store and completeness unit tests in Frontend/tests/unit/profile-center/profileCenterStore.test.ts
- [x] T012 [P] [US1] Add multi-role profile editing integration test in Frontend/tests/integration/profile-center/profileEditingFlow.test.tsx

### Implementation for User Story 1

- [x] T013 [US1] Implement shared profile mutations, role-extension persistence, and soft-delete request handling in Frontend/src/features/profile-center/services/profileMockService.ts
- [x] T014 [P] [US1] Build shared identity editor in Frontend/src/features/profile-center/components/SharedProfileForm.tsx
- [x] T015 [P] [US1] Build role-specific extension workspace in Frontend/src/features/profile-center/components/RoleExtensionTabs.tsx
- [x] T016 [P] [US1] Build linked records summary panel in Frontend/src/features/profile-center/components/LinkedRecordsPanel.tsx
- [x] T017 [P] [US1] Build completeness and missing-items summary in Frontend/src/features/profile-center/components/ProfileCompletenessCard.tsx
- [x] T018 [US1] Assemble the profile workspace page in Frontend/src/features/profile-center/ProfileCenterPage.tsx
- [x] T019 [US1] Wire profile-center navigation and route resolution in Frontend/src/routes/index.tsx

**Checkpoint**: User Story 1 is independently functional as the MVP profile workspace.

---

## Phase 4: User Story 2 - Verification, Trust, and Readiness Tracking (Priority: P1)

**Goal**: Let users submit verification materials, monitor case status, view trust visibility, and understand completeness/readiness actions.

**Independent Test**: Submit a verification case, simulate review and escalation timing, verify trust badge visibility updates, and confirm remediation guidance appears when evidence expires or review requires resubmission.

### Tests for User Story 2

- [x] T020 [P] [US2] Add verification escalation and trust eligibility unit tests in Frontend/tests/unit/profile-center/verificationPolicies.test.ts
- [x] T021 [P] [US2] Add verification center integration test in Frontend/tests/integration/profile-center/verificationCenterFlow.test.tsx

### Implementation for User Story 2

- [x] T022 [US2] Implement verification submission, review state, and escalation logic in Frontend/src/features/profile-center/services/verificationMockService.ts
- [x] T023 [US2] Implement trust eligibility and visibility rules in Frontend/src/features/profile-center/services/trustMockService.ts
- [x] T024 [P] [US2] Build verification checklist and status panel in Frontend/src/features/profile-center/components/VerificationChecklistPanel.tsx
- [x] T025 [P] [US2] Build trust badge visibility panel in Frontend/src/features/profile-center/components/TrustBadgeStatusCard.tsx
- [x] T026 [US2] Assemble the verification center page in Frontend/src/features/profile-center/VerificationCenterPage.tsx
- [x] T027 [US2] Surface verification readiness prompts from the main workspace in Frontend/src/features/profile-center/ProfileCenterPage.tsx

**Checkpoint**: User Story 2 is independently functional with verification and trust workflows.

---

## Phase 5: User Story 3 - Account Security and Communication Preferences (Priority: P2)

**Goal**: Let users control security settings, notification preferences, and account lifecycle actions while enforcing mandatory alert policies.

**Independent Test**: Update security settings and notification channels, verify mandatory categories cannot be disabled, confirm security actions generate audit entries, and validate deletion-request lifecycle remains restricted but observable.

### Tests for User Story 3

- [x] T028 [P] [US3] Add security and notification policy unit tests in Frontend/tests/unit/profile-center/settingsPolicies.test.ts
- [x] T029 [P] [US3] Add account settings integration test in Frontend/tests/integration/profile-center/settingsFlow.test.tsx

### Implementation for User Story 3

- [x] T030 [US3] Implement security and notification preference mutations with audit emission in Frontend/src/features/profile-center/services/settingsMockService.ts
- [x] T031 [P] [US3] Build security settings panel in Frontend/src/features/profile-center/components/SecurityPreferencesPanel.tsx
- [x] T032 [P] [US3] Build notification preferences panel in Frontend/src/features/profile-center/components/NotificationPreferencesPanel.tsx
- [x] T033 [P] [US3] Build account lifecycle controls panel in Frontend/src/features/profile-center/components/AccountLifecyclePanel.tsx
- [x] T034 [US3] Integrate settings and deletion-request workflows in Frontend/src/features/profile-center/ProfileCenterPage.tsx

**Checkpoint**: User Story 3 is independently functional for account safety and communication control.

---

## Phase 6: User Story 4 - Administrative Oversight and Compliance Operations (Priority: P2)

**Goal**: Give admins a unified console for user directory search, verification review, trust override governance, status actions, compliance monitoring, notes, and audit history.

**Independent Test**: Search and filter users, review verification cases, execute a dual-admin trust override, apply account status actions, record admin notes, and verify immutable audit history and per-target bulk outcomes.

### Tests for User Story 4

- [x] T035 [P] [US4] Add admin policy and dual-approval unit tests in Frontend/tests/unit/profile-center/adminPolicies.test.ts
- [x] T036 [P] [US4] Add admin console integration test in Frontend/tests/integration/profile-center/adminConsoleFlow.test.tsx
- [x] T037 [P] [US4] Add admin directory performance test in Frontend/tests/performance/profile-center/adminDirectory.performance.test.ts

### Implementation for User Story 4

- [x] T038 [US4] Implement admin directory, case handling, account status actions, and bulk operations in Frontend/src/features/profile-center/services/adminMockService.ts
- [x] T039 [P] [US4] Build admin user directory UI in Frontend/src/features/profile-center/components/AdminUserDirectoryTable.tsx
- [x] T040 [P] [US4] Build verification queue and compliance dashboard UI in Frontend/src/features/profile-center/components/VerificationQueuePanel.tsx and Frontend/src/features/profile-center/components/ComplianceDashboardPanel.tsx
- [x] T041 [P] [US4] Build trust override and account action controls in Frontend/src/features/profile-center/components/TrustBadgeControlPanel.tsx and Frontend/src/features/profile-center/components/AccountStatusActionsPanel.tsx
- [x] T042 [P] [US4] Build admin audit timeline and case notes UI in Frontend/src/features/profile-center/components/AdminAuditTimeline.tsx and Frontend/src/features/profile-center/components/AdminCaseNotesPanel.tsx
- [x] T043 [US4] Assemble the admin console page and route wiring in Frontend/src/features/profile-center/AdminProfileConsolePage.tsx and Frontend/src/routes/index.tsx

**Checkpoint**: User Story 4 is independently functional for admin and compliance operations.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, responsiveness, contract evidence, and implementation readiness for integration.

- [x] T044 [P] Record contract consistency and quickstart validation evidence in specs/008-profile-center/checklists/validation-evidence.md
- [x] T045 [P] Add responsive/loading/error-state polish across Frontend/src/features/profile-center/ProfileCenterPage.tsx, Frontend/src/features/profile-center/VerificationCenterPage.tsx, and Frontend/src/features/profile-center/AdminProfileConsolePage.tsx
- [x] T046 [P] Document adapter seams and payload examples in Frontend/src/features/profile-center/services/contracts.ts
- [x] T047 Run full frontend validation and capture results in specs/008-profile-center/checklists/validation-evidence.md
- [x] T048 Run the quickstart workflow end-to-end and update implementation notes in specs/008-profile-center/quickstart.md

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1: Setup**: No dependencies; starts immediately.
- **Phase 2: Foundational**: Depends on Phase 1 and blocks all user stories.
- **Phase 3: User Story 1**: Depends on Phase 2 only.
- **Phase 4: User Story 2**: Depends on Phase 2 only.
- **Phase 5: User Story 3**: Depends on Phase 2 only.
- **Phase 6: User Story 4**: Depends on Phase 2 only.
- **Phase 7: Polish**: Depends on the user stories targeted for release.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories after foundation; recommended MVP starting point.
- **US2 (P1)**: No dependency on other stories after foundation; can run in parallel with US1.
- **US3 (P2)**: No dependency on other stories after foundation; can run once shared store and contracts exist.
- **US4 (P2)**: No dependency on other stories after foundation; uses the same foundational fixtures and governance rules.

### Within Each User Story

- Tests and validation tasks are written before implementation tasks for that story.
- Mock service logic precedes page assembly.
- Isolated components marked [P] can be built in parallel once their service contract is stable.
- Story route wiring comes after the story page exists.

### Recommended Execution Order

- Complete Setup and Foundational phases first.
- Deliver **US1** as MVP.
- Deliver **US2** next or in parallel with US1 if staffing allows.
- Deliver **US3** and **US4** after the user workspace and admin fixtures are stable.
- Finish with Polish and validation evidence.

---

## Parallel Opportunities

- T002 and T003 can run in parallel after T001.
- T005, T006, and T007 can run in parallel after T004.
- T011 and T012 can run in parallel for US1.
- T014, T015, T016, and T017 can run in parallel after T013.
- T020 and T021 can run in parallel for US2.
- T024 and T025 can run in parallel after T022 and T023.
- T028 and T029 can run in parallel for US3.
- T031, T032, and T033 can run in parallel after T030.
- T035, T036, and T037 can run in parallel for US4.
- T039, T040, T041, and T042 can run in parallel after T038.
- T044, T045, and T046 can run in parallel during final polish.

---

## Parallel Example: User Story 1

```bash
Task: "T011 [US1] Add store and completeness unit tests in Frontend/tests/unit/profile-center/profileCenterStore.test.ts"
Task: "T012 [US1] Add multi-role profile editing integration test in Frontend/tests/integration/profile-center/profileEditingFlow.test.tsx"
Task: "T014 [US1] Build shared identity editor in Frontend/src/features/profile-center/components/SharedProfileForm.tsx"
Task: "T015 [US1] Build role-specific extension workspace in Frontend/src/features/profile-center/components/RoleExtensionTabs.tsx"
```

## Parallel Example: User Story 2

```bash
Task: "T020 [US2] Add verification escalation and trust eligibility unit tests in Frontend/tests/unit/profile-center/verificationPolicies.test.ts"
Task: "T021 [US2] Add verification center integration test in Frontend/tests/integration/profile-center/verificationCenterFlow.test.tsx"
Task: "T024 [US2] Build verification checklist and status panel in Frontend/src/features/profile-center/components/VerificationChecklistPanel.tsx"
Task: "T025 [US2] Build trust badge visibility panel in Frontend/src/features/profile-center/components/TrustBadgeStatusCard.tsx"
```

## Parallel Example: User Story 3

```bash
Task: "T028 [US3] Add security and notification policy unit tests in Frontend/tests/unit/profile-center/settingsPolicies.test.ts"
Task: "T029 [US3] Add account settings integration test in Frontend/tests/integration/profile-center/settingsFlow.test.tsx"
Task: "T031 [US3] Build security settings panel in Frontend/src/features/profile-center/components/SecurityPreferencesPanel.tsx"
Task: "T032 [US3] Build notification preferences panel in Frontend/src/features/profile-center/components/NotificationPreferencesPanel.tsx"
```

## Parallel Example: User Story 4

```bash
Task: "T035 [US4] Add admin policy and dual-approval unit tests in Frontend/tests/unit/profile-center/adminPolicies.test.ts"
Task: "T036 [US4] Add admin console integration test in Frontend/tests/integration/profile-center/adminConsoleFlow.test.tsx"
Task: "T039 [US4] Build admin user directory UI in Frontend/src/features/profile-center/components/AdminUserDirectoryTable.tsx"
Task: "T040 [US4] Build verification queue and compliance dashboard UI in Frontend/src/features/profile-center/components/VerificationQueuePanel.tsx and Frontend/src/features/profile-center/components/ComplianceDashboardPanel.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational.
3. Complete Phase 3: User Story 1.
4. Validate the profile workspace independently using the US1 independent test and the quickstart flow.

### Incremental Delivery

1. Foundation first: routes, types, fixtures, store, guards, contract tests.
2. Deliver US1 for the user-facing profile workspace MVP.
3. Deliver US2 for verification and trust readiness.
4. Deliver US3 for account safety and notification controls.
5. Deliver US4 for admin and compliance operations.
6. Finish with Phase 7 validation evidence and polish.

### Parallel Team Strategy

1. One developer completes foundational contracts/store/fixtures.
2. After Phase 2:
   - Developer A focuses on US1.
   - Developer B focuses on US2.
   - Developer C focuses on US3.
   - Developer D focuses on US4.
3. Rejoin for Phase 7 validation and integration polish.

---

## Notes

- [P] tasks touch different files and are intended for parallel execution.
- Every user story is independently testable after Phase 2.
- Mock contracts must stay aligned with specs/008-profile-center/contracts/frontend-mock-contracts.md.
- Validation evidence is part of the required deliverable, not optional cleanup.
