# Implementation Plan: Acceptance Center

**Branch**: `006-acceptance-center-workflow` | **Date**: 2026-04-02 | **Spec**: `/specs/006-acceptance-center-workflow/spec.md`
**Input**: Feature specification from `/specs/006-acceptance-center-workflow/spec.md` and user direction to build frontend with mock data.

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Deliver the Acceptance Center as a frontend-first feature in the existing React + TypeScript app using stable mock contracts. The implementation covers acceptance readiness, room/trade checklist execution, defect lifecycle tracking, final decision + co-sign flow, payment/retention release gating, closeout evidence pack generation, and warranty handover reminders. Mock services are contract-first and backend-replaceable, with explicit validation coverage for major-defect gating, two-step manual payment override approvals, immutable sign-off history, and export/package completeness.

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React Router, Vite, Ant Design, Vitest, React Testing Library, Playwright (existing stack)  
**Storage**: Mock in-memory fixtures in frontend service layer for this phase (no backend persistence changes)  
**Testing**: ESLint, Vitest unit/integration/performance, optional Playwright e2e, contract-schema checks for mock adapters  
**Target Platform**: Modern desktop/mobile browsers supported by the existing Vite app
**Project Type**: Web application (frontend feature module with mock service contracts)  
**Performance Goals**: Acceptance dashboard first render <= 2.5s in local baseline; checklist/defect interactions settle <= 500ms with mock adapters; evidence pack generation feedback <= 2s UI response  
**Constraints**: No backend/API changes in this phase; acceptance decision and payment-gate semantics must match spec exactly; history immutability modeled in UI state/contracts; locale semantics aligned with renovation portal copy rules  
**Scale/Scope**: Single feature slice under `Frontend/src/features` covering 4 primary pages, 21 FRs from spec, and mock contracts for acceptance, defects, retention, closeout, and warranty flows

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Product stream declaration: `renovation-portal`.
- Backend impact statement: No backend contracts, backend validation, persistence semantics, or core backend domain logic are changed in this phase.
- Frontend/mock-first governance: PASS (Exception)
  - Clause reference: Constitution Principle III (frontend-first exception for mock-first/pure interaction features) and Principle II (contract-first boundary).
  - Rationale: User requested frontend with mock data for rapid UX and workflow validation while preserving backend-replaceable interfaces.
  - Mock contract path: `/specs/006-acceptance-center-workflow/contracts/frontend-mock-contracts.md`.
  - Validation tasks to close exception in implementation: contract-schema validation, unit/integration tests for acceptance and payment gates, and build/lint/performance checks in Frontend.

Principle-by-principle gate status:
- Principle I (Product Stream & Scope): PASS
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
- Principle IV (Renovation Portal Stream Rules): PASS
- Principle V (Validation, Evidence, Documentation Sync): PASS

### Post-Design Re-Check (after Phase 1)

- Principle I (Product Stream & Scope): PASS
  - Design artifacts remain scoped to renovation-portal acceptance workflow.
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
  - `data-model.md` and `contracts/frontend-mock-contracts.md` define stable frontend/mock boundaries without backend mutation.
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
  - Frontend-first is still justified; follow-up tasks include contract consistency checks and integration-ready adapter seams.
- Principle IV (Renovation Portal Stream Rules): PASS
  - Legal reminders, payment/retention semantics, evidence handling, and acceptance states are aligned with the feature spec.
- Principle V (Validation, Evidence, Documentation Sync): PASS
  - Plan includes measurable quality gates and generated design artifacts (`research.md`, `data-model.md`, `quickstart.md`, contracts).

## Project Structure

### Documentation (this feature)

```text
specs/006-acceptance-center-workflow/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── frontend-mock-contracts.md
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
Frontend/
├── src/
│   ├── features/
│   │   └── acceptance-center/
│   │       ├── AcceptanceDashboardPage.tsx
│   │       ├── InspectionPage.tsx
│   │       ├── DefectDetailPage.tsx
│   │       ├── AcceptanceSummaryPage.tsx
│   │       ├── components/
│   │       │   ├── AcceptanceReadinessCard.tsx
│   │       │   ├── ChecklistMatrix.tsx
│   │       │   ├── DefectLogTable.tsx
│   │       │   ├── RetentionReleasePanel.tsx
│   │       │   ├── SignatureTimeline.tsx
│   │       │   └── WarrantyCountdownCard.tsx
│   │       ├── mock/
│   │       │   ├── acceptanceCase.fixture.ts
│   │       │   ├── checklist.fixture.ts
│   │       │   ├── defects.fixture.ts
│   │       │   └── warranty.fixture.ts
│   │       ├── services/
│   │       │   ├── acceptanceMockService.ts
│   │       │   ├── defectMockService.ts
│   │       │   ├── retentionMockService.ts
│   │       │   └── closeoutMockService.ts
│   │       ├── state/
│   │       │   └── acceptanceCenterStore.ts
│   │       └── types/
│   │           └── acceptanceCenter.types.ts
│   ├── routes/
│   │   └── index.tsx
│   └── services/
│       └── adapters/
└── tests/
  ├── unit/
  │   └── acceptance-center/
  ├── integration/
  │   └── acceptance-center/
  └── performance/
    └── acceptance-center/
```

**Structure Decision**: Use the existing frontend feature-first structure in `Frontend/` and implement Acceptance Center as a dedicated feature module with contract-driven mock services. This keeps UI, domain state, mock adapters, and tests co-located while preserving a direct path to backend API cutover by replacing service adapters.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Frontend-first + mock-first exception (Principle III) | User explicitly requested frontend with mock data for this feature phase | Backend-first would delay UX/workflow validation and is unnecessary because no backend semantics change in scope |
