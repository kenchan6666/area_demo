# Implementation Plan: Unified Profile Center

**Branch**: `008-profile-center` | **Date**: 2026-04-02 | **Spec**: `/specs/008-profile-center/spec.md`
**Input**: Feature specification from `/specs/008-profile-center/spec.md` and user direction to build frontend with mock data.

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Build the Unified Profile Center as a frontend-first, contract-driven feature module in the existing React + TypeScript app, using mock services and fixtures that are backend-replaceable. Deliver unified multi-role profile editing, verification center workflow, trust badge governance, security and notification settings, linked records view, admin review operations, and immutable audit-oriented interactions aligned with clarified compliance rules.

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React Router, Ant Design, i18next, Vitest, React Testing Library  
**Storage**: Mock fixtures + in-memory feature state for this phase; no backend persistence changes  
**Testing**: Frontend lint + unit + integration + performance + build gates (`npm run validate`)  
**Target Platform**: Modern desktop/mobile browsers supported by Vite
**Project Type**: Web application (frontend feature module + mock contract adapters)  
**Performance Goals**: Profile Center initial render <= 2.5s local baseline; profile section save feedback <= 1s for mock flow; admin directory filter response <= 3s under normal local load  
**Constraints**: No backend API/domain/persistence changes in this phase; all clarified semantics must be enforced in frontend mocks (7-year retention metadata, 72-hour verification escalation, dual-admin trust override, soft-delete behavior, optimistic concurrency conflict handling)  
**Scale/Scope**: 4 user stories, 32 functional requirements, 9 entities, 13 measurable outcomes; one feature module under `Frontend/src/features/profile-center`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Product stream declaration: `renovation-portal`.
- Backend impact statement: No backend contracts, backend validation, persistence semantics, or core backend domain logic are changed in this phase.
- Frontend/mock-first governance: PASS (Exception)
  - Clause reference: Principle III (risk-governed frontend-first exception) and Principle II (contract-first boundary).
  - Rationale: User explicitly requested frontend + mock data delivery; scope is UX/flow validation with replaceable contracts and no backend mutation.
  - Contract file path: `/specs/008-profile-center/contracts/frontend-mock-contracts.md`.
  - Validation tasks that close exception: contract-shape consistency checks, unit/integration coverage for verification escalation, trust override dual confirmation, soft-delete retention behavior, concurrency conflict handling, and full `npm run validate` in `Frontend/`.

Principle-by-principle gate status:
- Principle I (Product Stream & Scope): PASS
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
- Principle IV (Renovation Portal Stream Rules): PASS
- Principle V (Validation, Evidence, Documentation Sync): PASS

### Post-Design Re-Check (after Phase 1)

- Principle I (Product Stream & Scope): PASS
  - Design artifacts remain fully within renovation-portal profile and admin operations scope.
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
  - Contract document and data model define backend-replaceable shapes without backend code change.
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
  - Frontend-first remains justified; quickstart and contract docs include explicit integration seams.
- Principle IV (Renovation Portal Stream Rules): PASS
  - Compliance, trust, audit, and account lifecycle semantics are preserved and not redefined by UI.
- Principle V (Validation, Evidence, Documentation Sync): PASS
  - Research, data model, contracts, and quickstart outputs are present and aligned with measurable criteria.

## Project Structure

### Documentation (this feature)

```text
specs/008-profile-center/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── frontend-mock-contracts.md
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
Frontend/
├── src/
│   ├── features/
│   │   └── profile-center/
│   │       ├── ProfileCenterPage.tsx
│   │       ├── VerificationCenterPage.tsx
│   │       ├── AdminProfileConsolePage.tsx
│   │       ├── components/
│   │       │   ├── SharedProfileForm.tsx
│   │       │   ├── RoleExtensionTabs.tsx
│   │       │   ├── VerificationQueuePanel.tsx
│   │       │   ├── TrustBadgeControlPanel.tsx
│   │       │   ├── SecurityPreferencesPanel.tsx
│   │       │   ├── NotificationPreferencesPanel.tsx
│   │       │   ├── LinkedRecordsPanel.tsx
│   │       │   └── AdminAuditTimeline.tsx
│   │       ├── mock/
│   │       │   ├── profiles.fixture.ts
│   │       │   ├── verification.fixture.ts
│   │       │   ├── trust.fixture.ts
│   │       │   ├── adminCases.fixture.ts
│   │       │   └── audit.fixture.ts
│   │       ├── services/
│   │       │   ├── contracts.ts
│   │       │   ├── profileMockService.ts
│   │       │   ├── verificationMockService.ts
│   │       │   ├── trustMockService.ts
│   │       │   ├── adminMockService.ts
│   │       │   └── policyGuards.ts
│   │       ├── state/
│   │       │   └── profileCenterStore.ts
│   │       └── types/
│   │           └── profileCenter.types.ts
│   ├── routes/
│   │   └── index.tsx
│   └── services/
│       └── adapters/
└── tests/
  ├── unit/
  │   └── profile-center/
  ├── integration/
  │   └── profile-center/
  └── performance/
    └── profile-center/
```

**Structure Decision**: Use the existing frontend feature-first architecture under `Frontend/src/features` with a dedicated `profile-center` module that co-locates typed contracts, fixtures, and mock services. This ensures easy future replacement with live API adapters while keeping backend untouched for this phase.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Frontend-first + mock-first exception (Principle III) | User requested frontend implementation with mock data and no backend scope | Backend-first would slow delivery and add unnecessary backend churn for this bounded phase |
