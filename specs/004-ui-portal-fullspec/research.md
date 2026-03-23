# Phase 0 Research - UI Design and Web Portal Full Layout

## Decision 1: Deliver prototype in existing Frontend Vite app
- Decision: Use the existing `Frontend/` React + TypeScript project as the prototype host.
- Rationale: The repository already contains a runnable Vite app and dependency management setup, minimizing setup overhead and aligning with the constitution principle on simplicity.
- Alternatives considered: Create a new app under `frontend/`; rejected due to duplicate structure and higher maintenance cost.

## Decision 2: Use Ant Design foundations with role-specific layout composition
- Decision: Implement global layout primitives (top nav, side nav, content frame, quick tools rail) with Ant Design/Pro layout patterns and shared design tokens.
- Rationale: This supports consistency across all role surfaces and maps directly to mandatory layout and style requirements.
- Alternatives considered: Build custom CSS-only component system; rejected due to slower delivery and higher risk of UX inconsistency.

## Decision 3: Enforce RBAC in UI via route and action visibility contracts
- Decision: Model role/scope behavior with a centralized visibility matrix used by route guards and action-level authorization checks.
- Rationale: A single policy contract ensures deterministic hidden/disabled/forbidden/read-only outcomes and improves testability.
- Alternatives considered: Ad hoc role checks scattered per component; rejected due to inconsistency and regression risk.

## Decision 4: Integrate ECharts 5 for timeline and budget visualizations
- Decision: Use ECharts 5-based components for Gantt-like progress and budget threshold displays.
- Rationale: ECharts satisfies mandatory visualization requirements while supporting responsive rendering and semantic color states.
- Alternatives considered: Pure table-based visualizations; rejected because they do not meet required chart-oriented behavior.

## Decision 5: Integrate Fabric.js for floor-plan and area interactions
- Decision: Implement floor-plan editing and area measurement with Fabric.js interaction patterns.
- Rationale: Fabric.js provides the required drag/shape interaction and supports deviation warning logic around area thresholds.
- Alternatives considered: SVG custom editor from scratch; rejected due to higher implementation complexity and timeline risk.

## Decision 6: Localization policy and legal-copy boundaries
- Decision: Default all UI to zh-HK and keep legal/contract/evidence/risk-warning copy strictly zh-HK, while allowing en and zh-CN for configured non-legal/supporting UI contexts.
- Rationale: This resolves language ambiguity while preserving compliance and user readability in Hong Kong contexts.
- Alternatives considered: Full language parity across all copy; rejected because it introduces legal review complexity and policy conflict.

## Decision 7: Non-functional gates for prototype and release-readiness
- Decision: Adopt explicit targets: p95 dashboard load <= 3.0s (4G), monthly availability >= 99.5%, 30-minute idle timeout, and 7-year evidence/audit retention support in UI workflows.
- Rationale: These decisions convert non-functional expectations into testable outcomes and align with constitution performance/testing principles.
- Alternatives considered: Leave targets undefined until implementation; rejected because it weakens planning and acceptance gating.

## Decision 8: Evidence integrity and dispute workflow UX
- Decision: Treat evidence metadata display (timestamp/hash/admissibility) as a first-class UI contract across contracts/progress/chat contexts.
- Rationale: This directly supports trust, legal process usability, and consistency across dispute-sensitive surfaces.
- Alternatives considered: Restrict integrity cues to evidence-only screens; rejected because users need consistent cues where records are consumed.

## Decision 9: Constitution-aligned testing obligations
- Decision: Require implementation planning to include automated unit, integration/contract, and E2E tests for critical paths (role/scope, risk states, evidence integrity, localization boundaries, and mobile flows).
- Rationale: Constitution Principle II and delivery workflow require mandatory automated testing, not optional testing.
- Alternatives considered: Defer testing until implementation stabilizes; rejected due to governance non-compliance and regression risk.

## Decision 10: Requirement traceability and deliverable coverage
- Decision: Maintain explicit mapping from functional/success criteria to implementation tasks and include required handoff outputs (design spec artifacts, icon resources, interaction demo references, RBAC annotations).
- Rationale: Constitution compliance expectations require requirement-to-task traceability and verifiable completion evidence.
- Alternatives considered: Story-level grouping without requirement mapping; rejected due to auditability gaps.
