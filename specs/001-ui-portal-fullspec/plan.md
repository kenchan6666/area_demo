# Implementation Plan: UI Design and Web Portal Full Layout

**Branch**: `001-ui-portal-fullspec` | **Date**: 2026-03-25 | **Spec**: `/specs/001-ui-portal-fullspec/spec.md`
**Input**: Feature specification from `/specs/001-ui-portal-fullspec/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Deliver a production-grade Hong Kong renovation portal UI in the existing `Frontend/` React + TypeScript app, covering owner/contractor/cs_lawyer/admin role surfaces, strict role/scope UI enforcement, risk and lock-state semantics, evidence integrity interactions, zh-HK-first localization boundaries, and responsive H5 behavior. The implementation follows the existing research/data model/contracts artifacts and validates outcomes through unit, integration/contract, E2E, and performance suites.

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: Ant Design 5.x (+ Pro Layout), React Router 7.x, ECharts 6.x (5.0-compatible usage), Fabric.js 6.x, i18next, Vitest, Playwright  
**Storage**: Frontend session/UI state only (no new backend persistence introduced by this feature)  
**Testing**: Vitest (unit/integration/performance), Playwright (E2E), contract-style tests under `tests/integration/contracts`  
**Target Platform**: Modern evergreen browsers; desktop (>1024), tablet (768-1024), mobile H5 (<768)  
**Project Type**: Web application frontend (single existing app under `Frontend/`)  
**Performance Goals**: Dashboard p95 initial load <= 3.0s on 4G; portal monthly availability >= 99.5%  
**Constraints**: zh-HK mandatory default; legal/contract/evidence/risk-warning copy fixed to zh-HK; 30-minute idle timeout re-auth gate; 7-year evidence/audit retention UX visibility; WCAG 2.1 AA baseline with 44px tap targets and min 14px body text  
**Scale/Scope**: 4 user stories, 42 functional requirements, 11 success criteria, 7 key domain entities across role-based portal layouts

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Gate I - Code Quality as a Release Gate: PASS
  - Feature is contained in existing typed modules and feature-sliced directories (`src/features`, `src/layouts`, `src/services`, `src/i18n`).
- Gate II - Testing Standards Are Non-Negotiable: PASS
  - Plan and artifacts include unit + integration/contract + E2E + performance validation mapped to FR/SC requirements.
- Gate III - User Experience Consistency by Default: PASS
  - Shared tokens, risk semantics, route-forbidden handling, and zh-HK policy provide consistent cross-surface behavior.
- Gate IV - Performance Requirements Must Be Measured: PASS
  - Explicit measurable gates are defined (p95 <= 3.0s, monthly availability >= 99.5%) and reflected in performance tests.
- Gate V - Simplicity and Maintainability: PASS
  - No new workspace/service split; implementation remains inside the existing `Frontend/` app with reusable primitives.

### Post-Design Re-Check (after Phase 1)

- Gate I - Code Quality as a Release Gate: PASS
  - `data-model.md` and contracts define stable boundaries for layout, role policy, risk, session, and evidence modules.
- Gate II - Testing Standards Are Non-Negotiable: PASS
  - `quickstart.md` and contracts include explicit verification artifacts and test commands for all critical paths.
- Gate III - User Experience Consistency by Default: PASS
  - `ui-surface-contract.md` enforces deterministic hidden/disabled/read_only/forbidden outcomes and consistent risk/evidence semantics.
- Gate IV - Performance Requirements Must Be Measured: PASS
  - Performance/availability gates are preserved in validation flow and performance test suites.
- Gate V - Simplicity and Maintainability: PASS
  - Architecture remains single-app and avoids premature abstraction or duplicate UI systems.

## Project Structure

### Documentation (this feature)

```text
specs/001-ui-portal-fullspec/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── ui-surface-contract.md
├── checklists/
├── tasks.md
└── traceability-matrix.md
```

### Source Code (repository root)

```text
Frontend/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   │   ├── access-control/
│   │   ├── budget/
│   │   ├── dashboard/
│   │   ├── evidence/
│   │   ├── floor-plan/
│   │   └── progress/
│   ├── i18n/
│   ├── layouts/
│   ├── routes/
│   ├── services/
│   ├── styles/
│   └── types/
└── tests/
    ├── unit/
    ├── integration/
    │   └── contracts/
    ├── e2e/
    ├── performance/
    └── fixtures/
```

**Structure Decision**: Use the existing single `Frontend/` web app and implement feature behavior in feature-sliced modules with shared policy/layout/services layers. This minimizes operational complexity while preserving strong testability and requirement traceability.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
