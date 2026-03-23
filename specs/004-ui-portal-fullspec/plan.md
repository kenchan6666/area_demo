# Implementation Plan: UI Design and Web Portal Full Layout (Hong Kong Renovation Platform)

**Branch**: `004-ui-portal-fullspec` | **Date**: 2026-03-19 | **Spec**: `specs/004-ui-portal-fullspec/spec.md`
**Input**: Feature specification from `/specs/004-ui-portal-fullspec/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Deliver a production-grade, mobile-first Hong Kong renovation portal UI prototype with role-based surfaces (owner, contractor, CS/lawyer, admin), risk-first visual semantics, compliance-oriented evidence indicators, and responsive interaction patterns. The implementation uses the existing `Frontend` React + TypeScript app and introduces Ant Design-based design foundations, role/scope visibility contracts, charting and floor-plan integrations, and measurable non-functional gates (p95 4G load <= 3.0s, monthly availability target >= 99.5%, 30-minute idle timeout, and 7-year evidence/audit retention behavior).

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React, Ant Design, Ant Design Pro layout patterns, ECharts 5.x, Fabric.js, React Router, i18n support libraries, JWT cookie-based auth integration  
**Storage**: N/A for frontend persistence; browser memory/session state only for UI behavior (tokens remain HttpOnly cookie-managed by backend)  
**Testing**: Vitest + React Testing Library (unit/component), Playwright (critical flow E2E), contract tests for role visibility matrix and localization boundaries  
**Target Platform**: Modern evergreen browsers on desktop and mobile web (H5), baseline 375x812 mobile and >1024 desktop  
**Project Type**: Web application (frontend prototype in existing `Frontend` app, backend-integrated interfaces mocked where needed)  
**Performance Goals**: p95 initial dashboard load <= 3.0s on 4G mobile; deterministic risk-state feedback and responsive interactions under target viewports  
**Constraints**: zh-HK legal-first copy constraints; 30-minute idle timeout; role/scope RBAC enforcement; 7-year evidence/audit retention represented in exportable UI flows; no token exposure to script-readable storage  
**Scale/Scope**: 4 primary role surfaces, 40+ functional requirements, responsive behavior across mobile/tablet/desktop, and core tools (dashboard, budget, gantt, floor-plan, evidence/chat cues)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Gate 1 - Code Quality as Release Gate: PASS
  - Plan scope uses bounded feature modules and shared UI contracts to preserve readability and maintainability.
- Gate 2 - Testing Standards Are Non-Negotiable: PASS
  - Testing strategy includes unit, integration/contract, and E2E layers for critical role/risk/evidence journeys.
- Gate 3 - UX Consistency by Default: PASS
  - Shared design tokens, risk semantics, localization policy, and feedback patterns are centralized across stories.
- Gate 4 - Performance Requirements Must Be Measured: PASS
  - Explicit p95 load target and validation workflow are defined.
- Gate 5 - Simplicity and Maintainability: PASS
  - Single existing frontend app is extended without introducing unnecessary architectural layers.

### Post-Design Re-Check (after Phase 1)

- Gate 1 - Code Quality as Release Gate: PASS
  - Data model and contracts define clear boundaries, reducing ad hoc logic spread.
- Gate 2 - Testing Standards Are Non-Negotiable: PASS
  - Contracts and quickstart contain explicit validation targets for critical paths.
- Gate 3 - UX Consistency by Default: PASS
  - Layout, role-state behavior, localization boundaries, and risk/evidence cues are consistently modeled.
- Gate 4 - Performance Requirements Must Be Measured: PASS
  - p95 load, timeout, and retention signals remain measurable in design outputs.
- Gate 5 - Simplicity and Maintainability: PASS
  - Deliverables stay within one frontend path and avoid unnecessary abstraction.

## Project Structure

### Documentation (this feature)

```text
specs/004-ui-portal-fullspec/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
Frontend/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── dashboard/
│   │   ├── budget/
│   │   ├── progress/
│   │   ├── floor-plan/
│   │   ├── evidence/
│   │   └── access-control/
│   ├── layouts/
│   ├── routes/
│   ├── services/
│   ├── styles/
│   └── i18n/
├── public/
└── tests/
    ├── unit/
    ├── integration/
    └── e2e/

specs/004-ui-portal-fullspec/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── contracts/
```

**Structure Decision**: Use a single web-application structure rooted at `Frontend/` with feature-sliced modules under `Frontend/src/features` and centralized layout/style/i18n/service layers. This supports rapid prototype review while meeting maintainability constraints.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
