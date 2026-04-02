# Phase 0 Research - Acceptance Center (Frontend + Mock Data)

## Decision 1: Frontend-first implementation with contract-driven mock adapters
- Decision: Build Acceptance Center in the existing Frontend app first, backed by mock service adapters and fixtures.
- Rationale: User requested frontend with mock data; this enables rapid UX and workflow validation without backend changes.
- Alternatives considered: Backend-first delivery; rejected because current scope does not require backend domain or persistence changes.

## Decision 2: Keep acceptance lifecycle as explicit state machine
- Decision: Model acceptance lifecycle using only standardized states: not_ready, inspection_in_progress, accepted_with_defects, accepted, rejected, reinspection_required, closed.
- Rationale: Explicit states prevent semantic drift between dashboard, inspection, summary, and payment-gating views.
- Alternatives considered: Derived/free-form status labels; rejected because they are harder to validate and localize consistently.

## Decision 3: Enforce checklist and defect evidence requirements at contract boundary
- Decision: Defect creation contract requires room, category, severity, deadline, assignee, timestamp, and at least one media record.
- Rationale: This aligns with FR-005 and ensures dispute/warranty evidence completeness before data reaches UI state.
- Alternatives considered: Optional evidence upload; rejected due to legal/dispute risk and non-compliance with requirements.

## Decision 4: Model payment override as separate approval workflow
- Decision: Represent manual final-payment override as a request requiring two distinct approvals (owner and admin/finance) before release eligibility flips.
- Rationale: Captures clarified governance rule and keeps override auditability explicit.
- Alternatives considered: Single approver override; rejected because it conflicts with clarified requirement and weakens financial control.

## Decision 5: Use append-only event history for immutable sign-off behavior
- Decision: Store acceptance and defect actions in append-only event timeline records in mock domain data.
- Rationale: FR-017 requires immutability after final sign-off; append-only model preserves traceability while allowing read access.
- Alternatives considered: Mutable records with last-updated snapshot only; rejected because historical evidence can be lost.

## Decision 6: Closeout package generated as deterministic bundle payload
- Decision: Generate closeout package as structured payload (checklist summary, defect ledger, media index, signature list, decision snapshot, export metadata).
- Rationale: Supports predictable PDF/archive export behavior and testability before real file pipeline integration.
- Alternatives considered: Free-form report text only; rejected because it is not robust for downstream export and verification.

## Decision 7: Warranty reminders represented via schedule policy in feature state
- Decision: Capture warranty start/end dates, reminder lead windows, and notification recipients in warranty records linked to acceptance case.
- Rationale: Supports pre-expiry reminders and later claim traceability.
- Alternatives considered: Hardcoded reminder timing; rejected because contracts may vary and policy must remain configurable.

## Decision 8: Frontend contracts remain backend-replaceable
- Decision: All feature data access goes through acceptance/defect/retention/closeout service interfaces.
- Rationale: Maintains contract-first architecture and minimizes UI refactor when real APIs are introduced.
- Alternatives considered: Components reading fixtures directly; rejected due to coupling and migration risk.

## Decision 9: Validation strategy emphasizes integration and contract assertions
- Decision: Validate through unit tests for reducer/rule logic, integration tests for cross-page workflows, and contract-shape checks for mock adapters.
- Rationale: Provides risk-appropriate evidence for acceptance gating, payment blocking, and evidence package completeness.
- Alternatives considered: Visual snapshot-only testing; rejected because it cannot prove business-rule correctness.

## Decision 10: Performance budgets for interactive inspection workflows
- Decision: Set explicit budgets: dashboard route render <= 2.5s; checklist item update and defect status transition <= 500ms UI settle time; closeout package action feedback <= 2s.
- Rationale: Ensures the inspection workflow remains responsive for multi-room projects.
- Alternatives considered: No explicit performance gates; rejected because regressions would be hard to catch early.
