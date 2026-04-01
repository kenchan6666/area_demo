# Phase 0 Research - Contract Management Page (Frontend + Mock Data)

## Decision 1: Frontend-first implementation with mock domain services
- Decision: Deliver this feature entirely in the existing Frontend app, with all data interactions routed through mock service adapters.
- Rationale: The user explicitly requested frontend with mock data; this reduces delivery risk while preserving realistic product flows for validation.
- Alternatives considered: Build backend services first; rejected because it expands scope and delays UI/UX validation.

## Decision 2: Contract-first mock API schema for stable UI development
- Decision: Define a stable interface contract for contract draft, risk checks, progress reminders, dispute evidence, and evidence-pack output before component wiring.
- Rationale: A contract-first boundary prevents mock-shape drift and enables future backend substitution with minimal UI refactor.
- Alternatives considered: Inline fixtures directly in components; rejected due to duplication and weak maintainability.

## Decision 3: Role- and case-scoped permission enforcement in UI state
- Decision: Enforce evidence visibility/edit rules at the case-role boundary: case-related roles can view, only uploader and owner can edit/delete.
- Rationale: This resolves clarified requirement FR-016 and protects sensitive records in demo and production-aligned flows.
- Alternatives considered: Broad organization-level visibility; rejected due to privacy and dispute-risk concerns.

## Decision 4: Signature effectiveness rule modeled as explicit status machine
- Decision: Contract effectiveness is modeled with explicit signature states and only becomes active when owner and contractor signatures are both completed.
- Rationale: This implements clarified FR-004 and keeps legal state transitions auditable.
- Alternatives considered: Single-party effectiveness; rejected because it conflicts with clarified business rule.

## Decision 5: Payment risk gating with mandatory acknowledgment metadata
- Decision: For upfront payment >60%, allow progression only after mandatory risk acknowledgment and reason capture in audit trail.
- Rationale: Matches clarified FR-006 while preserving user autonomy and traceability.
- Alternatives considered: Hard block above 60%; rejected as too rigid for real-world negotiation cases.

## Decision 6: Delay reminder policy is parameterized per contract
- Decision: Default delay threshold is 3 days, with per-contract override; reminders are generated from schedule variance against that threshold.
- Rationale: This reflects clarified FR-014 and supports different project rhythms.
- Alternatives considered: Global fixed threshold; rejected because project complexity varies.

## Decision 7: Retention policy represented as immutable metadata in audit/evidence records
- Decision: Mark dispute evidence and audit records with retention policy metadata enforcing a minimum 7-year lifecycle.
- Rationale: Implements clarified FR-020 and keeps compliance behavior explicit in data contracts.
- Alternatives considered: No explicit retention metadata; rejected due to governance ambiguity.

## Decision 8: Risk findings use deterministic color-state mapping
- Decision: Risk outputs must map deterministically to green/yellow/red states with structured reason and suggested action.
- Rationale: This supports legal readability and consistent UX interpretation across budget, clauses, and progress alerts.
- Alternatives considered: Score-only numeric output; rejected as less understandable for non-technical users.

## Decision 9: Evidence package output is generated summary payload (mock PDF-ready)
- Decision: Evidence package generation returns a structured bundle payload (case header, index, attachment list, timeline summary) suitable for PDF rendering.
- Rationale: Enables end-to-end dispute workflow testing before file-rendering integration.
- Alternatives considered: Raw zip-only output; rejected because legal review needs readable narrative summary.

## Decision 10: Testing strategy emphasizes contract + integration with mock determinism
- Decision: Validate feature via unit tests for form/rule logic, integration tests for page flows with mock services, and contract tests for mock API schemas.
- Rationale: Satisfies constitution testing gate and prevents regressions when replacing mocks with real APIs.
- Alternatives considered: UI snapshot-only testing; rejected due to weak behavioral assurance.

## Decision 11: Fixture versioning metadata is mandatory
- Decision: Mock responses include fixture version metadata (for example: `appliedVersion`) to make behavior provenance explicit during test and migration phases.
- Rationale: Versioned fixtures reduce schema drift risk and support backward-compatible evolution when real APIs are introduced.
- Alternatives considered: Unversioned fixture sets; rejected because change impact is harder to trace.

## Decision 12: Service adapter boundary supports progressive backend cutover
- Decision: Keep frontend domain services behind a stable adapter interface with swappable mock and real API implementations.
- Rationale: Enables staged rollout to backend APIs without rewriting page components or breaking acceptance tests.
- Alternatives considered: Component-level conditional data sources; rejected due to high coupling and test complexity.
