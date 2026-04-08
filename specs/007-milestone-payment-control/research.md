# Phase 0 Research - Milestone Payment Control

## Context
Feature stream: renovation-portal
Delivery mode: frontend-first (mock data)
Goal: validate payment safety workflow without backend changes while preserving backend-replaceable contracts.

## Decision 1: Delivery strategy
- Decision: Use frontend-first implementation with mock service adapters and contract-first interfaces.
- Rationale: Scope is interaction workflow validation; backend semantics are unchanged in this phase and user requested mock-data frontend delivery.
- Alternatives considered: Backend-first API implementation was rejected for this phase because it delays UI workflow validation and creates unnecessary backend churn.

## Decision 2: Contract format for mock integration
- Decision: Define a markdown interface contract in `contracts/frontend-mock-contracts.md` and mirror it with TypeScript domain types in feature code.
- Rationale: Human-readable contract documentation plus typed frontend shapes reduces mismatch risk and enables future adapter swap.
- Alternatives considered: Ad-hoc fixture-only shapes were rejected because they are brittle and hard to align with later real APIs.

## Decision 3: Milestone release authorization policy
- Decision: Require explicit homeowner approval for every milestone release; allow dual-admin confirmed override with mandatory reason.
- Rationale: Matches clarified risk controls and prevents implicit release behavior that could cause over-payment disputes.
- Alternatives considered: Auto-release on stage acceptance was rejected due to weak homeowner protection and audit ambiguity.

## Decision 4: Duplicate payment protection
- Decision: Simulate idempotency checks in mock services using request key `(projectId, milestoneId, amount)` with 10-minute replay window.
- Rationale: Prevents accidental duplicate submissions and keeps behavior compatible with production payment-gateway expectations.
- Alternatives considered: Client-side button disable only was rejected because it does not protect against retries or race submissions.

## Decision 5: Dispute escalation SLA
- Decision: Auto-escalate unresolved disputes at 14 days with notification events.
- Rationale: Provides deterministic dispute progression and aligns with clarified requirement FR-024.
- Alternatives considered: Manual-only escalation was rejected because cases can stall and violate expected service timeliness.

## Decision 6: Immutable evidence and audit behavior
- Decision: Model audit timeline and evidence log as append-only records in mock domain state.
- Rationale: Preserves legal traceability semantics and enforces non-destructive history behavior early.
- Alternatives considered: Mutable overwrite history was rejected because it undermines dispute defensibility.

## Decision 7: Frontend state organization
- Decision: Keep payments domain state within a feature-local store (`paymentsStore`) with selector-based derived summaries.
- Rationale: Keeps feature isolated and easy to replace with API-backed state while avoiding global state expansion.
- Alternatives considered: Immediate global app-store integration was rejected due to unnecessary coupling for initial mock-first scope.

## Decision 8: Validation strategy
- Decision: Validate with `npm run validate` plus payment-focused unit/integration tests for release gates, disputes, refunds, and exports.
- Rationale: Aligns with constitution evidence expectations and catches rule regressions before integration.
- Alternatives considered: Lint/build-only validation was rejected because it cannot prove workflow rule correctness.

## Decision 9: Payment risk indicator model
- Decision: Implement deterministic `low`/`medium`/`high` risk computation with machine-readable reason codes (`high-precompletion-paid-ratio`, `open-dispute-hold`, `major-defect-block`).
- Rationale: Removes ambiguity in homeowner risk visibility and supports measurable validation (SC-009).
- Alternatives considered: Single boolean risk flag was rejected because it lacks explanatory transparency and is not granular enough for warning UX.

## Decision 10: Recurring/installment execution behavior
- Decision: Model installment-capable payments as grouped `PaymentAttempt` records under a recurring execution context for eligible plans.
- Rationale: Satisfies FR-011 while keeping compatibility with future real gateway recurring APIs.
- Alternatives considered: Treat all recurring flows as one-off attempts was rejected because it cannot represent per-installment outcomes or retries.

## Decision 11: Retention policy semantics
- Decision: Model record retention policy as immutable metadata (`retentionUntil`) derived from transaction completion or dispute closure + 7 years.
- Rationale: Satisfies FR-025 at the domain-contract level for mock-first phase and keeps compliance behavior explicit.
- Alternatives considered: Deferring retention entirely to backend was rejected because it leaves policy behavior untestable in the planned phase.

## Resolved Clarifications
All prior `NEEDS CLARIFICATION` items are resolved in spec clarifications and mapped into plan/contract decisions.
