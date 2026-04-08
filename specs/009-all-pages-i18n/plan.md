# Implementation Plan: Portal-Wide Internationalization Coverage

**Branch**: `009-all-pages-i18n` | **Date**: 2026-04-03 | **Spec**: `/specs/009-all-pages-i18n/spec.md`
**Input**: Feature specification from `/specs/009-all-pages-i18n/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Deliver full owner-portal internationalization coverage for zh-HK, en, and zh-CN across all owner-facing routed pages and shared reusable components, while preserving compliance-sensitive copy in zh-HK. The implementation will stay frontend-first and contract-driven, extending the existing locale policy and store model, adding a centralized compliance-sensitive copy inventory, enforcing zh-HK fallback plus defect logging for missing keys, and validating coverage with unit/integration contract tests and full frontend validation gates.

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React Router 7, Ant Design 5, i18next, react-i18next, Vitest, React Testing Library  
**Storage**: Browser localStorage for locale preference (`owner.locale`) + versioned translation catalogs and compliance-copy inventory in frontend source files  
**Testing**: `npm run lint`, `npm run test:unit`, `npm run test:integration`, `npm run test:performance`, `npm run build`, and `npm run validate` in Frontend  
**Target Platform**: Modern desktop/mobile browsers supported by Vite
**Project Type**: Web application (frontend feature + contract-driven localization layer)  
**Performance Goals**: Language switch applies across current screen and navigation surfaces within 5 seconds; no blank/tokenized UI output for missing non-legal keys  
**Constraints**: No backend API/domain/persistence changes in this phase; compliance-sensitive copy remains zh-HK; selector labels fixed to 繁/EN/简; human review required for release strings  
**Scale/Scope**: All owner-facing routes (`/dashboard`, `/area-calculation`, `/budget`, `/progress`, `/contracts`, `/acceptance`, `/payments`, `/evidence`, `/profile`, `/verification-center`, `/support`) plus shared owner-workflow components

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Product stream declaration: `renovation-portal`.
- Backend impact statement: No backend contracts, backend validation, persistence semantics, or core backend domain logic are changed in this phase.
- Frontend/mock-first governance: PASS (Exception)
  - Clause reference: Principle III (risk-governed frontend-first exception) and Principle II (architecture boundaries and contract-first).
  - Rationale: Scope is owner-facing UI localization coverage and policy enforcement; no backend behavior changes are required for this release.
  - Contract file path: `/specs/009-all-pages-i18n/contracts/frontend-localization-contracts.md`.
  - Validation tasks that close exception: locale policy unit tests, localization contract integration tests, selector-label invariant tests, fallback/defect-signal tests, compliance-copy inventory traceability checks, and full `npm run validate` in Frontend.

Principle-by-principle gate status:
- Principle I (Product Stream & Scope): PASS
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
- Principle IV (Renovation Portal Stream Rules): PASS
- Principle V (Validation, Evidence, Documentation Sync): PASS

### Post-Design Re-Check (after Phase 1)

- Principle I (Product Stream & Scope): PASS
  - Data model and contracts remain strictly within owner-facing renovation-portal localization scope.
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
  - Contract definitions and data model keep integration seams explicit without backend mutation.
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
  - Frontend-first remains justified by unchanged backend semantics and contract-driven validation tasks.
- Principle IV (Renovation Portal Stream Rules): PASS
  - Legal/risk semantics are preserved via centralized compliance-sensitive zh-HK inventory and locale policy constraints.
- Principle V (Validation, Evidence, Documentation Sync): PASS
  - Research, data model, contracts, and quickstart outputs are complete and mapped to measurable success criteria.

## Project Structure

### Documentation (this feature)

```text
specs/009-all-pages-i18n/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── frontend-localization-contracts.md
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
Frontend/
├── src/
│   ├── app/
│   │   └── store.tsx
│   ├── i18n/
│   │   ├── messages.ts
│   │   ├── policy.ts
│   │   ├── complianceInventory.ts          # planned
│   │   ├── featureCatalog.ts               # planned
│   │   └── defects.ts                      # planned fallback defect signal helper
│   ├── routes/
│   │   └── index.tsx
│   ├── components/
│   │   ├── RoleNavigation.tsx
│   │   ├── QuickToolsRail.tsx
│   │   ├── MobileModal.tsx
│   │   └── MobileTabNav.tsx
│   └── features/
│       ├── dashboard/
│       ├── area-calculation/
│       ├── budget/
│       ├── progress/
│       ├── contract-management/
│       ├── acceptance-center/
│       ├── payments/
│       ├── evidence/
│       └── profile-center/
└── tests/
  ├── unit/
  │   └── i18n/
  ├── integration/
  │   └── contracts/
  └── performance/
```

**Structure Decision**: Use the existing frontend feature-first architecture and extend the current `Frontend/src/i18n` policy + catalog pattern into a contract-driven localization layer that all owner-facing features consume. No backend code path is modified in this phase.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Frontend-first + mock/contract-first exception (Principle III) | Feature scope is UI localization behavior and compliance-safe copy governance with no backend semantics change | Backend-first adds unnecessary coupling and slows owner-facing localization delivery without reducing risk for this bounded scope |

