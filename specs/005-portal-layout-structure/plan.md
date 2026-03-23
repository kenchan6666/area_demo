# Implementation Plan: Web Portal Layout - Full Layout Structure (MVP)

**Branch**: `005-portal-layout-structure` | **Date**: 2026-03-19 | **Spec**: `specs/005-portal-layout-structure/spec.md`
**Input**: Feature specification from `/specs/005-portal-layout-structure/spec.md`

**Note**: This plan is scoped to MVP delivery of owner-facing portal layout behavior and validation gates.

## Summary

Deliver an MVP owner portal layout with fixed top navigation, persistent left navigation, 12-grid dashboard modules (risk, progress, budget, quick tools, contractor card), floating chatbot behavior, and compliance-oriented footer. The approach extends the existing `Frontend` React + TypeScript app with policy-driven visibility, active-project context switching for multi-project owners, zh-HK default localization with override, WCAG 2.1 AA baseline accessibility, and measurable non-functional targets (dashboard load <= 3s, chatbot availability >= 99.0%).

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React, React Router, Ant Design/Pro layout, i18next/react-i18next, ECharts, Fabric.js  
**Storage**: N/A for persistent app data in this feature; runtime state in client store with profile/settings preference as source of locale and active project context  
**Testing**: Vitest + React Testing Library (unit/integration), Playwright (E2E), contract-style assertions for route visibility and layout states  
**Target Platform**: Modern desktop and mobile browsers (baseline desktop 1280x800, mobile 375x812)  
**Project Type**: Web application (frontend MVP in existing `Frontend` workspace)  
**Performance Goals**: Dashboard time-to-interactive for primary cards < 3.0s; monthly chatbot availability >= 99.0%  
**Constraints**: Personal data scope only, explicit forbidden state on disallowed deep-links, zh-HK default with user override, WCAG 2.1 AA for shell/core interactions, lock-state visual semantics (gray + lock badge)  
**Scale/Scope**: Owner surface only for MVP, 9 sidebar entries, 5 quick tools, multi-project switcher support, deterministic role/scope visibility behavior

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Gate 1 - Code Quality as Release Gate: PASS
  - Scope stays inside existing feature-sliced frontend paths with explicit contracts and model boundaries.
- Gate 2 - Testing Standards Are Non-Negotiable: PASS
  - Plan includes unit/integration/E2E validation and measurable success criteria for route, layout, and accessibility behavior.
- Gate 3 - UX Consistency by Default: PASS
  - Shared layout semantics, role-state patterns, zh-HK default policy, and lock/forbidden behavior are centralized.
- Gate 4 - Performance Requirements Must Be Measured: PASS
  - Explicit load and availability targets are defined and carried into quickstart validation.
- Gate 5 - Simplicity and Maintainability: PASS
  - MVP delivery reuses existing `Frontend` stack and avoids introducing new runtime services.

### Post-Design Re-Check (after Phase 1)

- Gate 1 - Code Quality as Release Gate: PASS
  - `data-model.md` and `contracts/ui-surface-contract.md` define stable boundaries for feature implementation.
- Gate 2 - Testing Standards Are Non-Negotiable: PASS
  - `quickstart.md` prescribes deterministic verification paths for unit/integration/E2E and acceptance evidence.
- Gate 3 - UX Consistency by Default: PASS
  - Contracts specify uniform behavior for hidden vs forbidden, lock-state rendering, locale handling, and project switching.
- Gate 4 - Performance Requirements Must Be Measured: PASS
  - MVP metrics remain explicit: dashboard load target and chatbot availability/fallback behavior.
- Gate 5 - Simplicity and Maintainability: PASS
  - Single-app architecture remains intact with no unnecessary abstraction layers.

## Project Structure

### Documentation (this feature)

```text
specs/005-portal-layout-structure/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-surface-contract.md
└── tasks.md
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
│   │   └── access-control/
│   ├── i18n/
│   ├── layouts/
│   ├── routes/
│   ├── services/
│   └── styles/
└── tests/
    ├── unit/
    ├── integration/
    ├── e2e/
    └── performance/
```

**Structure Decision**: Use the existing single frontend web-application structure under `Frontend/` and implement MVP behavior via existing feature modules, shared layout shell, centralized access policy logic, and scoped tests.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
