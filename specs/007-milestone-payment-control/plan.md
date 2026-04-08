# Implementation Plan: Milestone Payment Control

**Branch**: `007-milestone-payment-control` | **Date**: 2026-04-02 | **Spec**: `/specs/007-milestone-payment-control/spec.md`
**Input**: Feature specification from `/specs/007-milestone-payment-control/spec.md` and user direction to build the frontend.

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Build the frontend implementation of the milestone payment workflow using contract-driven mock data in the existing React + TypeScript app. The feature includes milestone schedule setup, acceptance-gated release requests, multi-method and installment-capable payments, dispute/refund lifecycle, immutable audit/evidence timeline, risk level computation with reason codes, and evidence export.

## Technical Context

**Language/Version**: TypeScript 5.9.x, React 19.x  
**Primary Dependencies**: React Router, Ant Design, i18next, Vitest, React Testing Library  
**Storage**: Mock fixtures + in-memory feature store; no backend persistence changes in this phase  
**Testing**: Frontend lint, unit, integration, performance tests, and build validation (`npm run validate`)  
**Target Platform**: Modern desktop/mobile browsers supported by Vite app  
**Project Type**: Web application (frontend feature module + mock service contracts)  
**Performance Goals**: Payments page first render <= 2.5s local baseline; release/payment interactions settle <= 500ms; status outcome response <= 60s; export action feedback <= 2s  
**Constraints**: No backend API/domain changes; all gating semantics must match spec (acceptance, dispute hold, dual-admin override, risk levels, idempotency); mock contracts must be backend-replaceable  
**Scale/Scope**: 4 user stories, 28 functional requirements, 7 key entities, and one payment feature module under `Frontend/src/features`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Product stream declaration: `renovation-portal`.
- Backend impact statement: No backend contracts, backend validation, persistence semantics, or core backend domain logic are changed in this phase.
- Frontend/mock-first governance: PASS (Exception)
  - Clause reference: Principle III (risk-governed frontend-first exception) and Principle II (contract-first boundary).
  - Rationale: User requested frontend build with mock data; scope is workflow validation with stable contracts and no backend mutation.
  - Contract file path: `/specs/007-milestone-payment-control/contracts/frontend-mock-contracts.md`.
  - Validation tasks that close exception: contract-schema checks, unit/integration coverage for release gates + installment flows + dispute/refund transitions + risk indicator outputs, and full `npm run validate` in Frontend.

Principle-by-principle gate status:
- Principle I (Product Stream & Scope): PASS
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
- Principle IV (Renovation Portal Stream Rules): PASS
- Principle V (Validation, Evidence, Documentation Sync): PASS

### Post-Design Re-Check (after Phase 1)

- Principle I (Product Stream & Scope): PASS
  - Design artifacts remain fully within renovation-portal payment workflows.
- Principle II (Architecture Boundaries & Contract-First): PASS (Exception)
  - Contracts and data model define backend-replaceable shapes without backend code changes.
- Principle III (Risk-Governed Delivery Order): PASS (Exception)
  - Frontend-first remains justified; quickstart and contract docs include integration-ready seams.
- Principle IV (Renovation Portal Stream Rules): PASS
  - Legal reminders, payment safety thresholds, risk semantics, and evidence semantics are preserved.
- Principle V (Validation, Evidence, Documentation Sync): PASS
  - Research, model, contract, and quickstart artifacts are generated and aligned.

## Project Structure

### Documentation (this feature)

```text
specs/007-milestone-payment-control/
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
│   │   └── payments/
│   │       ├── PaymentsPage.tsx
│   │       ├── MilestonePlanPage.tsx
│   │       ├── DisputesPage.tsx
│   │       ├── PaymentHistoryPage.tsx
│   │       ├── components/
│   │       │   ├── MilestoneScheduleTable.tsx
│   │       │   ├── ReleaseApprovalPanel.tsx
│   │       │   ├── PaymentMethodDrawer.tsx
│   │       │   ├── DisputeTimeline.tsx
│   │       │   ├── EvidenceExportPanel.tsx
│   │       │   └── PaymentTimelineTable.tsx
│   │       ├── mock/
│   │       │   ├── paymentPlan.fixture.ts
│   │       │   ├── milestone.fixture.ts
│   │       │   ├── attempts.fixture.ts
│   │       │   └── dispute.fixture.ts
│   │       ├── services/
│   │       │   ├── contracts.ts
│   │       │   ├── auditTrail.ts
│   │       │   ├── errorCodes.ts
│   │       │   ├── paymentMockService.ts
│   │       │   ├── gatewayMockService.ts
│   │       │   ├── refundMockService.ts
│   │       │   ├── disputeMockService.ts
│   │       │   ├── exportMockService.ts
│   │       │   ├── riskModel.ts
│   │       │   └── retentionPolicy.ts
│   │       ├── state/
│   │       │   └── paymentsStore.ts
│   │       └── types/
│   │           └── payments.types.ts
│   ├── routes/
│   │   └── index.tsx
│   └── services/
│       └── adapters/
└── tests/
  ├── unit/
  │   └── payments/
  ├── integration/
  │   └── payments/
  └── performance/
    └── payments/
```

**Structure Decision**: Use existing frontend feature-first architecture in `Frontend/`, implementing a dedicated `payments` feature with co-located mock fixtures, typed contracts, services, and tests. This preserves swap-in compatibility for future real API adapters.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Frontend-first + mock-first exception (Principle III) | User explicitly requested frontend build with mock data for fast validation | Backend-first adds delay and is unnecessary because no backend semantics are changed in this scoped phase |
