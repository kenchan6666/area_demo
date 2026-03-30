# Phase 0 Research - Web Portal Layout Full Structure (MVP)

## Decision 1: Implement MVP in existing Frontend app
- Decision: Build feature 005 within the existing `Frontend/` Vite React TypeScript project.
- Rationale: Existing tooling, route structure, and test harness already support this scope; this minimizes setup risk and aligns with constitution simplicity.
- Alternatives considered: Create a new app workspace; rejected because it duplicates infrastructure and delays delivery.

## Decision 2: Keep owner-scope policy centralized in route/access layer
- Decision: Use centralized policy evaluation and route guard behavior for hidden vs forbidden outcomes.
- Rationale: Spec requires deterministic handling of direct deep-links to disallowed surfaces and consistent role-state behavior.
- Alternatives considered: Per-component access checks; rejected due to inconsistency risk and harder testability.

## Decision 3: Enforce explicit forbidden response for disallowed deep-links
- Decision: Deep-link attempts to hidden/disallowed routes resolve to a forbidden page/state, not silent dashboard redirection.
- Rationale: Clarification session selected explicit forbid semantics; this is more auditable and user-transparent.
- Alternatives considered: Silent redirect and warning toast redirect; rejected because behavior is less explicit and harder to verify.

## Decision 4: Use zh-HK as default locale with user override
- Decision: Default locale is zh-HK for first-time sessions, with profile/settings override applied on next render.
- Rationale: Matches Hong Kong domain context while preserving user-preference flexibility.
- Alternatives considered: Fixed zh-HK and browser-only locale; rejected because they either reduce flexibility or produce nondeterministic UX.

## Decision 5: Preserve lock-state affordance as a UI contract
- Decision: Locked surfaces always render with gray background + lock badge and block state-changing interactions.
- Rationale: This is a mandatory visual and behavioral rule in the spec and supports consistent comprehension across modules.
- Alternatives considered: Disable-only controls without visual card state; rejected due to weaker affordance clarity.

## Decision 6: Support multi-project owners via mandatory active-project switcher
- Decision: Provide a required active-project selector in nav context and bind all dashboard modules/actions to selected project.
- Rationale: Clarified behavior prevents cross-project ambiguity and data leakage in personal scope.
- Alternatives considered: Single default project and aggregate multi-project dashboard; rejected because they hide context or create mixed-state confusion.

## Decision 7: Define chatbot outage fallback contract
- Decision: Target monthly chatbot availability >= 99.0%; during outage/degraded health keep button visible but disabled, with outage message and fallback link to 客服中心.
- Rationale: Preserves UI continuity and user support path while making reliability testable.
- Alternatives considered: Hide chatbot button entirely; rejected because it removes affordance and obscures outage state.

## Decision 8: Treat WCAG 2.1 AA as MVP accessibility baseline
- Decision: Enforce WCAG 2.1 AA for dashboard shell and core interactions (keyboard navigation, focus visibility, contrast).
- Rationale: Chosen clarification gives an explicit, measurable accessibility threshold for implementation and testing.
- Alternatives considered: No explicit standard, WCAG AAA, WCAG 2.2 AA; rejected for either ambiguity or unnecessary MVP overhead.

## Decision 9: Keep performance and availability targets explicit in plan artifacts
- Decision: Carry SC performance/availability targets into quickstart and validation workflow.
- Rationale: Constitution requires measurable non-functional gates before release.
- Alternatives considered: Defer targets to implementation phase; rejected because it weakens gating and traceability.

## Decision 10: Define MVP as owner-first, layout-complete behavior
- Decision: MVP covers owner layout shell, module rendering, role visibility, locale policy, project switching, chatbot fallback, and accessibility baseline.
- Rationale: This captures full value for the owner dashboard journey while avoiding non-owner expansion.
- Alternatives considered: Include contractor/admin expansion in same feature; rejected because it broadens scope beyond clarified requirements.
