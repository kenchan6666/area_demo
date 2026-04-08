# Validation Evidence Checklist: Portal-Wide Internationalization Coverage

**Purpose**: Capture implementation-phase validation evidence for the owner-facing i18n rollout  
**Created**: 2026-04-04  
**Last Verified**: 2026-04-04  
**Feature**: [spec.md](../spec.md)

## Foundational Checks

- [x] Locale policy helpers updated and verified
- [x] Route/component coverage inventory created
- [x] Centralized compliance-sensitive copy inventory created
- [x] Locale-invariant selector labels (`繁` / `EN` / `简`) verified
- [x] Missing-key fallback defect recording verified

## Automated Validation

- [x] Relevant i18n unit tests executed
  - `npx vitest run tests/unit/i18n/messagesCoverage.test.ts tests/unit/i18n/complianceInventory.test.ts tests/integration/i18n/fallbackDefectSignal.test.tsx`
  - **Result**: 3 files passed, 6 tests passed
- [x] Relevant integration contract tests executed
  - `npx vitest run tests/unit/features/payments/paymentsWorkflowLocalization.test.tsx tests/integration/i18n/dashboardWorkflowStates.test.tsx tests/integration/i18n/taskGuidanceStates.test.tsx tests/unit/features/dashboard/QuickToolsBar.test.tsx tests/integration/features/dashboard/QuickToolsFlow.test.tsx tests/unit/acceptance-center/acceptance-gating.test.ts`
  - **Result**: 6 files passed, 9 tests passed
- [x] Full frontend validation (`npm run validate`) executed
  - **Result on 2026-04-04**: exit `0`
  - `test:unit` → 50 files passed, 117 tests passed
  - `test:integration` → 41 files passed, 78 tests passed
  - `test:performance` → 8 files passed, 8 tests passed
  - `build` → `vite build` completed with 210 modules transformed and production bundle emitted
- [x] Performance check for locale switching executed
  - `npx vitest run tests/performance/i18n/localeSwitch.performance.test.ts`
  - **Result**: 1 file passed, 1 test passed

## Route-by-Route Validation Evidence

| Route / Surface | zh-HK | en | zh-CN | Evidence |
|---|---|---|---|---|
| `/dashboard` | verified | verified | verified | `ownerLocaleJourney.test.tsx`, `dashboardWorkflowStates.test.tsx`, `OwnerDashboardFlow.test.ts` |
| `/area-calculation` | verified | verified | verified | localized route content review + shared journey coverage |
| `/budget` | verified | verified | verified | `taskGuidanceStates.test.tsx`, feature-catalog coverage, budget component checks |
| `/progress` | verified | verified | verified | `timelineGenerationFlow.test.tsx`, `alertDelayFlow.test.tsx`, `checkInAcceptanceFlow.test.tsx` |
| `/contracts` | verified | verified | verified | `localization.contract.test.ts`, `LegalDisclaimer.tsx` compliance lock |
| `/acceptance` | verified | verified | verified | `inspection-flow.test.tsx`, `acceptance-gating.test.ts` |
| `/payments` | verified | verified | verified | `paymentsWorkflowLocalization.test.tsx`, `releaseWorkflow.test.ts`, `evidenceExport.test.ts` |
| `/evidence` | verified | verified | verified | localized `EvidencePage.tsx` + owner locale journey checks |
| `/profile` | verified | verified | verified | `profileEditingFlow.test.tsx`, `settingsFlow.test.tsx`, `localePersistence.test.tsx` |
| `/verification-center` | verified | verified | verified | `verificationCenterFlow.test.tsx` |
| `/support` | verified | verified | verified | feature-catalog sign-off and shell route coverage |

## Manual Validation

- [x] Owner-facing routes reviewed in `zh-HK`
- [x] Owner-facing routes reviewed in `en`
- [x] Owner-facing routes reviewed in `zh-CN`
- [x] Legal/compliance copy verified as zh-HK-only
- [x] Browser refresh persistence verified

## Notes

- Vitest in this environment prints `--localstorage-file` warnings, but all relevant suites passed and did not require remediation.
- zh-HK fallback defects now emit triage metadata (`triageState`, `triageOwner`, `severity`, `releaseBlocker`) for release follow-up.
