<!--
Sync Impact Report
- Version change: template-placeholder -> 1.0.0
- Modified principles:
	- [PRINCIPLE_1_NAME] -> I. Code Quality as a Release Gate
	- [PRINCIPLE_2_NAME] -> II. Testing Standards Are Non-Negotiable
	- [PRINCIPLE_3_NAME] -> III. User Experience Consistency by Default
	- [PRINCIPLE_4_NAME] -> IV. Performance Requirements Must Be Measured
	- [PRINCIPLE_5_NAME] -> V. Simplicity and Maintainability
- Added sections:
	- Engineering Standards
	- Delivery Workflow
- Removed sections:
	- None
- Templates requiring updates:
	- ✅ updated: .specify/templates/plan-template.md
	- ✅ updated: .specify/templates/spec-template.md
	- ✅ updated: .specify/templates/tasks-template.md
	- ⚠ pending: .specify/templates/commands/*.md (directory not present)
- Follow-up TODOs:
	- None
-->

# ActionPro-P Constitution

## Core Principles

### I. Code Quality as a Release Gate
All production code MUST pass enforceable quality gates before merge and
release. Changes MUST be readable, reviewable, and maintainable, with clear
domain naming, bounded file size, and no avoidable duplication.
Rationale: Code quality is required to reduce regressions and preserve delivery
speed over time.

### II. Testing Standards Are Non-Negotiable
Every feature MUST define measurable acceptance criteria and MUST include
automated tests at appropriate levels (unit, integration, and contract or
end-to-end when relevant). Tests for critical paths MUST fail before fixes and
MUST pass in CI before release.
Rationale: Testability and automated verification are required for safe change
management and reliable releases.

### III. User Experience Consistency by Default
User-facing behavior MUST remain consistent across pages and flows, including
wording, status semantics, error handling, and interaction feedback patterns.
zh-HK content MUST be primary and MUST remain consistent in tone and terminology
throughout the product.
Rationale: Consistent UX reduces cognitive load, support burden, and user error.

### IV. Performance Requirements Must Be Measured
Each feature MUST declare measurable performance budgets and MUST provide
evidence that budgets are met before release. Performance regressions in
critical journeys MUST block release unless an explicit exception is approved.
Rationale: Performance is a product requirement and directly impacts trust and
task completion.

### V. Simplicity and Maintainability
Implementations MUST prefer simple designs with explicit tradeoffs, avoid
premature abstraction, and keep operational complexity proportional to business
value.
Rationale: Simpler systems are easier to test, maintain, and evolve safely.

## Engineering Standards

- Linting and formatting MUST run in CI and block merge on failure.
- Pull requests MUST include requirement traceability and test evidence.
- Critical defects MUST include a reproducible test before patching.
- Performance-sensitive changes MUST include before/after measurements.
- UX-impacting changes MUST include consistency checks against existing flows.

## Delivery Workflow

- Specifications MUST define measurable success criteria and acceptance tests.
- Plans MUST include explicit Constitution Check gates for all core principles.
- Tasks MUST include mandatory testing work and performance/UX validation where
	applicable.
- Implementation MUST not mark work complete without corresponding verification
	evidence.

## Governance

This constitution supersedes local conventions when conflicts occur.

Amendment procedure:
1. Propose amendment with rationale and impact analysis.
2. Update constitution and impacted templates in the same change.
3. Record version bump rationale using semantic versioning rules.

Versioning policy:
- MAJOR: Principle removal or incompatible governance change.
- MINOR: New principle or materially expanded mandatory guidance.
- PATCH: Clarification, wording, or non-semantic refinements.

Compliance review expectations:
- All plans MUST pass Constitution Check before implementation starts.
- All tasks MUST map to requirements and required quality/testing/performance
	checks.
- All releases MUST include evidence that testing and performance gates passed.

**Version**: 1.0.0 | **Ratified**: 2026-03-19 | **Last Amended**: 2026-03-19
