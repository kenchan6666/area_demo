# Frontend

React 19 + TypeScript + Vite frontend for the Hong Kong renovation protection portal.

## Contract Management Feature

The `/contracts` route now includes a mock-first Contract Management workspace for:

- contract draft editing with required clause validation
- dual-signature activation flow
- payment-risk acknowledgment for cumulative prepayment above 60%
- clause and quote risk scanning with deterministic green/yellow/red mapping
- variation order tracking for 後加／後減 work
- delay, quality, payment, and structure reminders
- evidence upload, delete, and bundle summary generation
- read-only reviewer mode for legal and consulting roles
- telemetry events for key user outcomes
- performance assertions for workspace load and risk scan response

## Acceptance Center Feature

The `/acceptance` route now includes a mock-first Acceptance Center workspace for:

- room-by-room and trade-by-trade final inspection checklist
- defect creation with required media evidence
- defect status transitions (`open`, `in_repair`, `pending_recheck`, `closed`)
- acceptance decision flow (`accepted`, `accepted_with_defects`, `rejected`)
- major-defect gating and waiver handling
- final payment and retention release evaluation gates
- two-step manual override approvals (owner + admin finance)
- closeout package generation and export (`pdf`, `project_archive`)
- warranty handover capture and reminder generation
- immutable history enforcement after final sign-off

## Scripts

- `npm run dev`: start Vite dev server
- `npm run build`: type-check and build
- `npm run lint`: run ESLint
- `npm run test`: start Vitest
- `npm run test:unit`: run unit tests
- `npm run test:integration`: run integration tests
- `npm run test:performance`: run performance assertions
- `npm run validate`: run lint, unit, integration, performance, and build checks

## Contract Management Test Coverage

Contract-management tests live under:

- `tests/unit/contract-management`
- `tests/integration/contract-management`
- `tests/performance/contract-management`

Current validated scenarios include:

- required clause validation and activation guards
- signing flow gating and active-contract transition
- risk mapping and risk-scan contract schemas
- reminder and evidence permission flows
- reviewer read-only rendering
- telemetry event schema and queue behavior
- performance thresholds for workspace load and risk scan response
