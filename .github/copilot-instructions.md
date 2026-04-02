# Project Guidelines

## Architecture
- Monorepo with two primary apps:
  - Backend: FastAPI service in Backend/app
  - Frontend: React + TypeScript + Vite app in Frontend/src
- Backend boundaries:
  - API routers in Backend/app/routers
  - Domain logic in Backend/app/services (grouped by package: pipeline, image, ocr, room, naming, analysis)
  - Runtime/config in Backend/app/core
- Frontend boundaries:
  - App shell/providers in Frontend/src/app
  - Feature modules in Frontend/src/features
  - Shared UI/layout/routes/services/types in Frontend/src/{components,layouts,routes,services,types}
- Link for deeper backend API surface and module ownership:
  - Backend/AGENT_ROUTER_GUIDE.md
  - Backend/app/services/SERVICES_STRUCTURE.md

## Build and Test
- Backend (Poetry, Python 3.12):
  - Install: poetry install
  - Run API: poetry run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
  - Test: poetry run pytest tests/ -v
  - Lint: poetry run ruff check app tests
  - Format: poetry run black app tests
- Frontend (npm + Vite):
  - Install: npm install
  - Dev server: npm run dev
  - Lint: npm run lint
  - Unit tests: npm run test:unit
  - Integration tests: npm run test:integration
  - E2E tests: npm run test:e2e
  - Performance tests: npm run test:performance
  - Build: npm run build
  - Full validation: npm run validate
- Run commands from each app directory (Backend or Frontend), not repository root.

## Conventions
- Backend dependency and task management is Poetry-first (avoid mixing ad-hoc pip commands unless required).
- Prefer grouped service import paths in backend (for example, app.services.pipeline.*, app.services.analysis.*) instead of introducing new flat app.services.* root modules.
- Keep API changes aligned with Backend/AGENT_ROUTER_GUIDE.md.
- Follow existing frontend feature-first structure under Frontend/src/features.
- Keep legal/compliance copy and risk semantics aligned with specs, especially:
  - specs/001-ui-portal-fullspec/spec.md
  - specs/004-contract-management-page/spec.md
- For language selector tests, assert locale-invariant labels (繁/EN/简) rather than full language names.

## Pitfalls and Gotchas
- Backend startup sets Paddle/PaddleOCR environment safeguards in Backend/app/main.py before model imports; preserve this ordering.
- Some backend tests are marked slow; prefer targeted test runs during iteration and use marker filtering when needed.
- Model artifacts and large data assets are not fully source-controlled in normal workflows; avoid committing generated bundles or heavyweight outputs.
- Large frontend/contract-management flows rely on strict test schema behavior; run npm run validate before finalizing cross-feature changes.

## Reference Docs
- Backend setup and behavior: Backend/README.md
- Frontend scripts and feature notes: Frontend/README.md
- Backend API guide: Backend/AGENT_ROUTER_GUIDE.md
- Backend services ownership: Backend/app/services/SERVICES_STRUCTURE.md
- Product and UX requirements: specs/001-ui-portal-fullspec/spec.md
- Layout structure spec: specs/002-portal-layout-structure/spec.md
- Floorplan pipeline spec: specs/003-floorplan-v1-1-unified/spec.md
- Contract management spec: specs/004-contract-management-page/spec.md
