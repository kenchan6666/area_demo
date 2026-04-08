# Phase 0 Research - Portal-Wide Internationalization Coverage

## Context
Feature stream: renovation-portal  
Delivery mode: frontend-first exception (contract-driven localization rollout)  
Goal: deliver complete owner-facing non-legal localization coverage for zh-HK, en, and zh-CN while preserving compliance-sensitive zh-HK copy.

## Decision 1: Runtime locale policy baseline
- Decision: Keep current locale policy (`zh-HK` default, `en`/`zh-CN` selectable for non-legal text, legal/compliance copy locked to zh-HK) and extend coverage.
- Rationale: Existing policy already aligns with spec clarifications and compliance constraints.
- Alternatives considered: Fully translatable legal copy was rejected because it conflicts with compliance-sensitive wording requirements.

## Decision 2: Missing-key behavior
- Decision: On missing non-legal key for selected locale, return zh-HK fallback and emit a localization defect signal for triage.
- Rationale: Avoids broken UI while making quality gaps auditable and actionable.
- Alternatives considered: Placeholder tokens in production were rejected for user experience risk; hard render failures were rejected for workflow disruption.

## Decision 3: Translation quality governance
- Decision: Require human-reviewed translations for all user-visible non-legal release strings; machine-generated drafts allowed only pre-review.
- Rationale: Reduces semantic drift and risk in renovation, payment, and contract-adjacent language.
- Alternatives considered: Fully automated production translation was rejected due to quality/compliance ambiguity.

## Decision 4: Compliance-sensitive copy governance
- Decision: Maintain one centralized, versioned compliance-sensitive zh-HK copy inventory shared across owner-facing pages/components.
- Rationale: Creates a single source of truth and enables release audit traceability.
- Alternatives considered: Team-local ownership of compliance strings was rejected due to drift risk.

## Decision 5: Selector label standard
- Decision: Use locale-invariant selector labels (繁, EN, 简) across all locales.
- Rationale: Prevents recursive label translation ambiguity and aligns with existing test conventions.
- Alternatives considered: Fully translated language names were rejected for inconsistency risk and higher test fragility.

## Decision 6: Surface coverage boundary
- Decision: Scope includes all owner-facing routed pages and shared reusable components used by owner workflows; non-owner portals excluded.
- Rationale: Matches clarified feature boundary and keeps rollout focused.
- Alternatives considered: Repository-wide all-role rollout was rejected as too broad for one feature cycle.

## Decision 7: Catalog architecture
- Decision: Continue centralized typed catalog under `Frontend/src/i18n` and incrementally migrate hardcoded feature strings into keyed entries grouped by feature domain.
- Rationale: Fits existing codebase pattern and simplifies consistency checks.
- Alternatives considered: Per-component inline dictionaries were rejected for duplication and maintenance overhead.

## Decision 8: Test and validation strategy
- Decision: Enforce full frontend validation gate plus targeted localization tests (policy, selector invariants, fallback behavior, route-level coverage, compliance inventory traceability).
- Rationale: Provides objective evidence for success criteria SC-001 through SC-011.
- Alternatives considered: Lint/build-only gate was rejected because localization regressions can pass compile checks.

## Resolved Clarifications
All clarification decisions recorded in the spec are reflected in plan constraints and phase-1 artifacts. No open `NEEDS CLARIFICATION` items remain.
