# Implementation Plan: Web Portal Layout — Full Layout Structure

**Branch**: `002-portal-layout-structure` | **Date**: 2026-03-24 | **Spec**: `specs/002-portal-layout-structure/spec.md`
**Input**: Feature specification from `/specs/002-portal-layout-structure/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Deliver the complete owner-portal layout MVP inside the existing `Frontend/` React + TypeScript app: a fixed top navbar, 240 px persistent sidebar, 12-column content grid, and footer shell; six dashboard modules (risk banner, gantt card, budget card, quick tools, contractor info card, floating chatbot); personal-scope role visibility rules; mandatory active-project switcher; zh-HK-first localization; WCAG 2.1 AA accessibility; and chatbot outage fallback. All visible surface behavior is defined by `ui-surface-contract.md` and validated with unit, integration/contract, and E2E tests. Non-functional gates: dashboard load < 3.0 s on broadband and chatbot monthly availability >= 99.0%.

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React, Vite 8.x, Ant Design (zh-HK locale + design tokens), React Router, Vitest + React Testing Library (unit/component tests), Playwright (E2E critical paths), contract test layer for route-guard and visibility-matrix outcomes  
**Storage**: N/A — browser session state only; no backend persistence for this feature; active-project context held in React state / store  
**Testing**: Vitest + React Testing Library (unit/component), contract tests for route-guard outcomes and visibility matrix invariants, Playwright (E2E owner journey at 1280×800 and 375×812)  
**Target Platform**: Modern evergreen browsers; desktop baseline 1280×800; mobile H5 baseline 375×812  
**Project Type**: Web application (owner-portal frontend, single `Frontend/` app, no new infrastructure layer)  
**Performance Goals**: Dashboard time-to-interactive (risk banner + gantt + budget card) < 3.0 s on standard broadband (SC-009); chatbot monthly availability >= 99.0% (SC-012)  
**Constraints**: zh-HK mandatory default locale; personal data scope only (owner's own projects); WCAG 2.1 AA for shell + core interactions; lock-state affordance (gray + badge) is an inviolable visual contract; explicit forbidden page for disallowed deep-links (no silent redirect)  
**Scale/Scope**: Single owner role, personal data scope, 25 FR + 14 SC, 11 domain entities, 4 user stories, responsive behavior across desktop and mobile viewports

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Gate I — Code Quality as a Release Gate: PASS
  - Feature modules are bounded inside the existing `Frontend/` app; shared layout, policy, and token layers prevent duplication.
- Gate II — Testing Standards Are Non-Negotiable: PASS
  - Testing strategy covers unit (shell/module components), contract (route-guard outcomes, visibility-matrix invariants, lockstate/localization/chatbot-fallback contracts), and E2E (owner journey on desktop and mobile).
- Gate III — User Experience Consistency by Default: PASS
  - Centralized design tokens, lock-state affordance contract, locale policy, and forbidden-state pattern are consistent across all surfaces; zh-HK is primary throughout.
- Gate IV — Performance Requirements Must Be Measured: PASS
  - SC-009 (< 3.0 s TTI) and SC-012 (>= 99.0% chatbot availability) are explicit measurable gates carried into quickstart validation and CI test commands.
- Gate V — Simplicity and Maintainability: PASS
  - MVP stays in the existing `Frontend/` app; no new workspace, no new infrastructure. Complexity is proportional to the feature's behavioral surface.

### Post-Design Re-Check (after Phase 1)

- Gate I — Code Quality as a Release Gate: PASS
  - Data model and contracts define clean entity boundaries; route-guard and visibility-matrix policy is isolated in the access-control layer.
- Gate II — Testing Standards Are Non-Negotiable: PASS
  - `ui-surface-contract.md` and `quickstart.md` specify required validation artifacts for every behavioral contract (visibility, localization, project switching, chatbot fallback, accessibility, performance).
- Gate III — User Experience Consistency by Default: PASS
  - Lock-state, forbidden-state, locale-default, and active-project binding are modeled consistently across all 11 domain entities.
- Gate IV — Performance Requirements Must Be Measured: PASS
  - SC-009 and SC-012 remain explicit, verifiable gates; quickstart includes the corresponding test commands.
- Gate V — Simplicity and Maintainability: PASS
  - All design artifacts are contained within `specs/002-portal-layout-structure/` and source modules within `Frontend/src/`.

## Project Structure

### Documentation (this feature)

```text
specs/002-portal-layout-structure/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output — 10 decisions resolved, no NEEDS CLARIFICATION
├── data-model.md        # Phase 1 output — 11 domain entities with validation rules
├── quickstart.md        # Phase 1 output — install, dev, build, manual checks, CI commands
├── contracts/
│   └── ui-surface-contract.md   # Phase 1 output — 8 behavioral contracts with verification artifacts
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
Frontend/
├── src/
│   ├── app/
│   │   ├── providers.tsx          # Session context and locale provider bootstrap
│   │   └── store.tsx              # Shared UI state (role, active project, risk state)
│   ├── layouts/
│   │   ├── PortalLayout.tsx       # Desktop shell (navbar + sidebar + content + footer)
│   │   └── PortalLayout.mobile.tsx # Mobile shell (hamburger drawer + single-column content)
│   ├── components/
│   │   ├── TopNavbar.tsx
│   │   ├── SidebarNav.tsx
│   │   ├── ProjectSwitcher.tsx
│   │   ├── ChatbotFloat.tsx
│   │   └── PortalFooter.tsx
│   ├── features/
│   │   ├── dashboard/
│   │   │   ├── OwnerDashboardPage.tsx
│   │   │   ├── ownerFixtures.ts
│   │   │   └── components/
│   │   │       ├── RiskBanner.tsx
│   │   │       ├── BudgetStatusCard.tsx
│   │   │       ├── QuickToolsBar.tsx
│   │   │       └── ContractorInfoCard.tsx
│   ├── progress/
│   │   └── components/
│   │       └── ProgressStatusCard.tsx  # lives in features/progress/components/
│   └── access-control/
│   │       ├── visibilityMatrix.ts   # Personal-scope owner visibility rules
│   │       ├── routeGuard.tsx        # Forbidden-state resolver for disallowed deep-links
│   │       └── ForbiddenPage.tsx
│   ├── i18n/
│   │   ├── policy.ts               # zh-HK default + override rules
│   │   └── messages.ts
│   ├── routes/
│   │   └── index.tsx
│   ├── services/
│   │   └── chatbotHealthService.ts  # Chatbot availability check + fallback contract
│   └── styles/
│       ├── tokens.css              # Design tokens (colors, spacing, radius, elevation)
│       └── accessibility.mobile.css
├── public/
└── tests/
    ├── unit/
    │   ├── features/dashboard/
    │   ├── features/access-control/
    │   ├── layouts/
    │   ├── i18n/
    │   └── services/
    ├── integration/
    │   └── contracts/
    │       ├── routeGuard.contract.test.ts
    │       ├── visibility.contract.test.ts
    │       ├── lockState.contract.test.ts
    │       ├── localization.contract.test.ts
    │       └── chatbotFallback.contract.test.ts
    ├── e2e/
    │   ├── owner-dashboard.spec.ts
    │   └── mobile-layout.spec.ts
    ├── performance/
    │   └── dashboard-load.perf.test.ts
    └── fixtures/
        └── TestFixtures.ts
```

**Structure Decision**: Single web-application structure rooted at `Frontend/`. Feature modules are co-located under `Frontend/src/features/dashboard/` and `Frontend/src/features/access-control/`. Shared layout, navigation, and chatbot components live at `Frontend/src/components/` and `Frontend/src/layouts/`. This follows the feature-sliced pattern already established by spec 004 and preserves the flat, maintainable module graph.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
