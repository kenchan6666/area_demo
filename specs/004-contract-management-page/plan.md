# Implementation Plan: Contract Management Page

**Branch**: `004-contract-management-page` | **Date**: 2026-03-30 | **Spec**: `/specs/004-contract-management-page/spec.md`
**Input**: Feature specification from `/specs/004-contract-management-page/spec.md` and user direction to build frontend with mock data.

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Deliver a frontend-first Contract Management page in the existing `Frontend/` React + TypeScript app using stable mock service contracts. The feature covers contract drafting, clause and quote risk detection, dual-signature effectiveness (owner + contractor), payment-risk acknowledgment for >60% upfront/cumulative ratio, in-progress legal reminders (default 3 days with per-contract override), structural safety alerts, dispute evidence management, and evidence-package summary generation. All behavior is validated through contract, unit, and integration tests with measurable performance and UX consistency gates.

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React Router, Vite, Vitest, React Testing Library, existing UI/store utilities in `Frontend/src`  
**Storage**: Mock in-memory fixtures in frontend service layer (no backend persistence in this feature phase)  
**Testing**: Vitest unit tests, integration tests with mock service adapters, contract tests for interface schema stability  
**Target Platform**: Modern desktop/mobile browsers running the existing Vite app
**Project Type**: Web application (frontend feature module)  
**Performance Goals**: Contract Management route initial render <= 2.5s baseline; risk scan interaction settle <= 500ms with mock adapters  
**Constraints**: zh-HK-first wording consistency, legal disclaimer always visible in legal guidance surfaces, mock contracts must be backend-replaceable, no violation of clarified signature/payment/evidence rules  
**Scale/Scope**: Single feature slice for `/contracts` owner journey, 20 FRs from spec, multi-role visibility rules but frontend mock implementation only

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Gate I - Code Quality as a Release Gate: PASS
  - Feature remains bounded to frontend modules and documented contracts; no duplicate policy logic outside contract/risk/evidence domains.
- Gate II - Testing Standards Are Non-Negotiable: PASS
  - Plan includes unit + integration + contract validation for signing gates, payment acknowledgment, reminders, and evidence permissions.
- Gate III - User Experience Consistency by Default: PASS
  - zh-HK-first content, consistent risk color semantics (green/yellow/red), and deterministic warning interactions are specified.
- Gate IV - Performance Requirements Must Be Measured: PASS
  - Explicit budgets defined for route render and scan interaction response; quickstart includes validation steps.
- Gate V - Simplicity and Maintainability: PASS
  - Frontend + mock data approach avoids premature backend complexity while preserving future backend replacement via contracts.

### Post-Design Re-Check (after Phase 1)

- Gate I - Code Quality as a Release Gate: PASS
  - `data-model.md` and `contracts/frontend-mock-contracts.md` define clean boundaries and reduce component-level schema drift.
- Gate II - Testing Standards Are Non-Negotiable: PASS
  - `quickstart.md` requires lint/build/unit/integration/performance runs; critical legal/business gates are explicitly testable.
- Gate III - User Experience Consistency by Default: PASS
  - Decision records enforce uniform risk language and legal guidance style across contract and dispute flows.
- Gate IV - Performance Requirements Must Be Measured: PASS
  - Measurable frontend budgets retained and tied to validation checklist.
- Gate V - Simplicity and Maintainability: PASS
  - No new runtime systems introduced; mock contracts provide controlled evolution path to real APIs.

## Project Structure

### Documentation (this feature)

```text
specs/004-contract-management-page/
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
│   │   └── contract-management/
│   │       ├── ContractManagementPage.tsx
│   │       ├── components/
│   │       │   ├── ContractDraftForm.tsx
│   │       │   ├── RiskFindingsPanel.tsx
│   │       │   ├── SignatureStatusCard.tsx
│   │       │   ├── ProgressLegalReminderPanel.tsx
│   │       │   └── EvidenceManagerPanel.tsx
│   │       ├── mock/
│   │       │   ├── contractWorkspace.fixture.ts
│   │       │   └── disputeEvidence.fixture.ts
│   │       ├── services/
│   │       │   ├── contractMockService.ts
│   │       │   ├── riskMockService.ts
│   │       │   └── evidenceMockService.ts
│   │       └── state/
│   │           └── contractManagementStore.ts
│   ├── routes/
│   │   └── index.tsx
│   ├── types/
│   │   └── domain.ts
│   └── i18n/
│       └── messages/
└── tests/
    ├── unit/
    │   └── contract-management/
    ├── integration/
    │   └── contract-management/
    └── performance/
        └── contract-management/
```

**Structure Decision**: Use the existing web frontend structure under `Frontend/` and implement contract-management as a feature module with dedicated mock fixtures/services. This keeps UI, mock domain logic, and tests co-located while preserving replacement path to real APIs via contract boundaries.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
