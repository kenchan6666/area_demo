# actionpro-p Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-03-25

## Active Technologies
- N/A for frontend persistence; browser memory/session state only for UI behavior (tokens remain HttpOnly cookie-managed by backend) (001-ui-portal-fullspec)
- TypeScript 5.9.x, React 19.x + React, React Router, Ant Design/Pro layout, i18next/react-i18next, ECharts, Fabric.js (002-portal-layout-structure)
- N/A for persistent app data in this feature; runtime state in client store with profile/settings preference as source of locale and active project contex (002-portal-layout-structure)
- TypeScript 5.9.x, React 19.x + React, Vite 8.x, Ant Design (zh-HK locale + design tokens), React Router, Vitest + React Testing Library (unit/component tests), Playwright (E2E critical paths), contract test layer for route-guard and visibility-matrix outcomes (002-portal-layout-structure)
- N/A — browser session state only; no backend persistence for this feature; active-project context held in React state / store (002-portal-layout-structure)
- TypeScript 5.9.x, React 19.x + Ant Design 5.x (+ Pro Layout), React Router 7.x, ECharts 6.x (5.0-compatible usage), Fabric.js 6.x, i18next, Vitest, Playwrigh (001-ui-portal-fullspec)
- Frontend session/UI state only (no new backend persistence introduced by this feature) (001-ui-portal-fullspec)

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
- 001-ui-portal-fullspec: Added TypeScript 5.9.x, React 19.x + Ant Design 5.x (+ Pro Layout), React Router 7.x, ECharts 6.x (5.0-compatible usage), Fabric.js 6.x, i18next, Vitest, Playwrigh
- 002-portal-layout-structure: Added TypeScript 5.9.x, React 19.x + React, Vite 8.x, Ant Design (zh-HK locale + design tokens), React Router, Vitest + React Testing Library (unit/component tests), Playwright (E2E critical paths), contract test layer for route-guard and visibility-matrix outcomes
- 002-portal-layout-structure: Added TypeScript 5.9.x, React 19.x + React, React Router, Ant Design/Pro layout, i18next/react-i18next, ECharts, Fabric.js


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
