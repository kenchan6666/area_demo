# Phase 0 Research - Unified Profile Center

## Context
Feature stream: renovation-portal
Delivery mode: frontend-first (mock data)
Goal: validate profile-center user/admin workflows with contract-first mocks and no backend code changes in this phase.

## Decision 1: Delivery strategy
- Decision: Implement frontend-first with typed mock service adapters and backend-replaceable contracts.
- Rationale: User explicitly requested frontend + mock data and current scope does not require backend semantic changes.
- Alternatives considered: Backend-first implementation was rejected for this phase because it slows workflow validation and increases cross-team coupling.

## Decision 2: Contract design approach
- Decision: Define markdown contracts in contracts/frontend-mock-contracts.md and mirror with TypeScript domain interfaces in feature code.
- Rationale: Human-readable + type-safe dual contract reduces drift risk and supports smooth adapter swap to real APIs.
- Alternatives considered: Fixture-only undocumented shapes were rejected because they are brittle and difficult to validate.

## Decision 3: Verification escalation policy
- Decision: Auto-escalate verification cases after 72 hours without reviewer action.
- Rationale: Matches clarified requirement and enables deterministic queue health monitoring.
- Alternatives considered: Manual-only escalation was rejected because cases can stall without predictable SLA behavior.

## Decision 4: Trust badge override governance
- Decision: Require two-step override where compliance_admin proposes and a second authorized admin confirms.
- Rationale: Prevents single-actor trust-state abuse while preserving operational flexibility.
- Alternatives considered: Single-admin override was rejected due to higher governance and audit risk.

## Decision 5: Deletion and retention lifecycle
- Decision: Apply immediate soft-delete for user-facing account access while retaining compliance and audit records for 7 years with restricted access.
- Rationale: Balances user deletion intent with compliance/audit obligations defined in the spec.
- Alternatives considered: Hard-delete was rejected because it conflicts with retention and legal review requirements.

## Decision 6: Concurrency behavior
- Decision: Use optimistic concurrency with record version checks and explicit conflict response guidance.
- Rationale: Prevents silent overwrite in multi-session edits without introducing heavy edit locks.
- Alternatives considered: Last-write-wins was rejected because it permits hidden data loss.

## Decision 7: State composition
- Decision: Keep feature-local state store in profile-center module with derived selectors for completeness, trust status, and admin queue views.
- Rationale: Isolates domain logic and avoids unnecessary global store coupling in mock-first phase.
- Alternatives considered: Centralized global state integration was rejected as premature for this scoped rollout.

## Decision 8: Testing and validation strategy
- Decision: Enforce Frontend validate gate plus focused unit/integration tests for key policy logic (escalation, trust override approvals, soft-delete restrictions, concurrency conflicts).
- Rationale: Aligns constitution evidence requirements with measurable success criteria.
- Alternatives considered: Lint/build only was rejected because policy regressions would not be detected.

## Decision 9: Mock data and role coverage strategy
- Decision: Seed fixtures that cover all declared user/admin role families and mixed-role accounts for extension-profile scenarios.
- Rationale: Ensures role-specific edge cases are testable before backend integration.
- Alternatives considered: Minimal homeowner-only fixtures were rejected because they miss multi-role and admin governance flows.

## Decision 10: External integration boundary for this phase
- Decision: Model notification delivery, compliance monitors, and linked records as mock adapters with explicit contract outputs and failure codes.
- Rationale: Keeps frontend interaction semantics realistic without binding to backend runtime dependencies.
- Alternatives considered: Hard-coding happy-path UI states was rejected because it obscures integration behavior and error handling.

## Resolved Clarifications
All clarification items from the feature specification are resolved and reflected in plan constraints, contracts, and data model definitions.
