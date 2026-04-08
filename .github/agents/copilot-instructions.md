# actionpro-p Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-04-03

## Active Technologies
- N/A for frontend persistence; browser memory/session state only for UI behavior (tokens remain HttpOnly cookie-managed by backend) (001-ui-portal-fullspec)
- TypeScript 5.9.x, React 19.x + React, React Router, Ant Design/Pro layout, i18next/react-i18next, ECharts, Fabric.js (002-portal-layout-structure)
- N/A for persistent app data in this feature; runtime state in client store with profile/settings preference as source of locale and active project contex (002-portal-layout-structure)
- TypeScript 5.9.x, React 19.x + React, Vite 8.x, Ant Design (zh-HK locale + design tokens), React Router, Vitest + React Testing Library (unit/component tests), Playwright (E2E critical paths), contract test layer for route-guard and visibility-matrix outcomes (002-portal-layout-structure)
- N/A — browser session state only; no backend persistence for this feature; active-project context held in React state / store (002-portal-layout-structure)
- TypeScript 5.9.x, React 19.x + Ant Design 5.x (+ Pro Layout), React Router 7.x, ECharts 6.x (5.0-compatible usage), Fabric.js 6.x, i18next, Vitest, Playwrigh (001-ui-portal-fullspec)
- Frontend session/UI state only (no new backend persistence introduced by this feature) (001-ui-portal-fullspec)
- TypeScript 5.9.x, React 19.x + React Router, Vite, Vitest, React Testing Library, existing UI/store utilities in `Frontend/src` (004-contract-management-page)
- Mock in-memory fixtures in frontend service layer (no backend persistence in this feature phase) (004-contract-management-page)
- TypeScript 5.x + React 18.x + Vite、React Router（既有路由）、Vitest（unit/integration）、前端日期處理函式庫（沿用專案現況） (005-hk-renovation-gantt)
- N/A（本期以 in-memory mock state 為主） (005-hk-renovation-gantt)
- TypeScript 5.x + React 18.x + Vite、React Router、Vitest、既有前端日期處理函式庫 (005-hk-renovation-gantt)
- TypeScript 5.9.x, React 19.x + React Router, Vite, Ant Design, Vitest, React Testing Library, Playwright (existing stack) (006-acceptance-center-workflow)
- Mock in-memory fixtures in frontend service layer for this phase (no backend persistence changes) (006-acceptance-center-workflow)
- TypeScript 5.9.x, React 19.x + React Router, Ant Design, i18next, Vitest, React Testing Library (007-milestone-payment-control)
- Mock fixtures + in-memory feature store; no backend persistence changes in this phase (007-milestone-payment-control)
- Mock fixtures + in-memory feature state for this phase; no backend persistence changes (008-profile-center)
- TypeScript 5.9.x, React 19.x + React Router 7, Ant Design 5, i18next, react-i18next, Vitest, React Testing Library (009-all-pages-i18n)
- Browser localStorage for locale preference (`owner.locale`) + versioned translation catalogs and compliance-copy inventory in frontend source files (009-all-pages-i18n)

- TypeScript 5.9.x, React 19.x + React, Ant Design, Ant Design Pro layout patterns, ECharts 5.x, Fabric.js, React Router, i18n support libraries, JWT cookie-based auth integration (001-ui-portal-fullspec)

## Project Structure

```text
src/
tests/
```

## Commands

npm test && npm run lint

## Code Style

TypeScript 5.9.x, React 19.x: Follow standard conventions

## Recent Changes
- 009-all-pages-i18n: Added TypeScript 5.9.x, React 19.x + React Router 7, Ant Design 5, i18next, react-i18next, Vitest, React Testing Library
- 008-profile-center: Added TypeScript 5.9.x, React 19.x + React Router, Ant Design, i18next, Vitest, React Testing Library
- 007-milestone-payment-control: Added TypeScript 5.9.x, React 19.x + React Router, Ant Design, i18next, Vitest, React Testing Library


<!-- MANUAL ADDITIONS START -->
## Design Context

### Users
- Primary: Hong Kong homeowners managing renovation contracts and risk checkpoints.
- Secondary: Contractors collaborating on signature, variation orders, and evidence workflows.
- Context: High-stakes legal/financial decisions; users need clarity, trust, and fast risk comprehension.

### Brand Personality
- 3 words: calm, authoritative, transparent.
- Emotional goal: reduce uncertainty while reinforcing procedural confidence.
- Tone: regulatory-professional, concise, and no-nonsense.

### Aesthetic Direction
- Direction: monochrome warm-gray editorial utility.
- Theme: light mode first, neutral warm gray/beige surfaces with semantic risk colors only for status.
- Anti-direction: flashy neon, gradient-heavy decorative palettes, playful visual language.

### Design Principles
1. Priority clarity over decoration; every visual element must support decision-making.
2. Use restrained monochrome surfaces with semantic color only for risk meaning.
3. Preserve strong information hierarchy via spacing rhythm, typography contrast, and section grouping.
4. Keep interactions smooth and subtle using transform/opacity-safe motion with reduced-motion support.
5. Ensure mobile readability and tap comfort without hiding critical contract actions.
<!-- MANUAL ADDITIONS END -->
