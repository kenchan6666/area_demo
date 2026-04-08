# Quickstart - Portal-Wide i18n Rollout (Owner-Facing)

## Goal
Implement and validate owner-facing internationalization coverage for zh-HK, en, and zh-CN across all scoped pages/components, including zh-HK fallback and compliance-copy governance.

## Prerequisites
- Node.js 20+
- npm installed
- Repository cloned locally

## 1. Install dependencies
Run from Frontend/:

```bash
npm install
```

## 2. Start development server
Run from Frontend/:

```bash
npm run dev
```

Open: http://localhost:5173

## 3. Implementation wiring checklist
- Keep locale policy logic in `Frontend/src/i18n/policy.ts`.
- Extend catalogs in `Frontend/src/i18n/messages.ts` and planned feature-domain catalog files.
- Add centralized compliance-sensitive inventory in planned `Frontend/src/i18n/complianceInventory.ts`.
- Ensure selector labels are fixed to 繁/EN/简.
- Use `owner.locale` persistence path for selected locale.
- Keep non-owner routes/components out of this feature scope.

## 4. Manual validation workflow
1. Open each owner-facing route (`/dashboard`, `/area-calculation`, `/budget`, `/progress`, `/contracts`, `/acceptance`, `/payments`, `/evidence`, `/profile`, `/verification-center`, `/support`) and verify non-legal content in zh-HK, en, zh-CN.
2. Confirm shared components (navigation, cards, dialogs, drawers, tooltips, banners, form states, empty/loading/error states) follow selected locale on each route.
3. Toggle language while remaining on a page and verify workflow context is preserved.
4. Refresh browser and verify selected locale persists.
5. Simulate missing non-legal key and verify zh-HK fallback plus defect signal emission.
6. Verify compliance-sensitive strings remain zh-HK regardless of selected locale.
7. Verify language selector labels remain 繁/EN/简 in all locales.

## 5. Automated validation
Run from Frontend/:

```bash
npm run lint
npm run test:unit
npm run test:integration
npm run test:performance
npm run build
```

Or full gate:

```bash
npm run validate
```

## 6. Contract consistency checks
- Ensure frontend localization service interfaces and fixture shapes match `contracts/frontend-localization-contracts.md`.
- Verify locale coercion and policy behavior for invalid preferences.
- Verify missing-key fallback behavior is deterministic and triageable.
- Verify compliance-sensitive copy traceability to centralized inventory keys.
- Verify selector labels are locale-invariant (`繁`, `EN`, `简`).

## 7. Exit criteria
- All owner-facing in-scope routes/components pass localization checks in zh-HK/en/zh-CN.
- No release-blocking untranslated non-legal strings remain on scoped surfaces.
- Compliance-sensitive strings are audited against centralized inventory.
- Frontend validation gates pass.

## 8. Verified implementation notes (2026-04-04)
- Locale selector is now live in `ProfileCenterPage` and keeps invariant labels `繁` / `EN` / `简`.
- Shared shell, dashboard, budget, progress, payments, acceptance, evidence, profile, and verification flows now render through the centralized UI catalogs.
- Compliance-sensitive copy remains zh-HK-only through `complianceInventory.ts` and `resolveMessage(..., 'legal')`.
- Missing non-legal keys now emit fallback triage records with owner/severity metadata for release follow-up.

### Verified commands

```bash
npx vitest run tests/unit/i18n/messagesCoverage.test.ts tests/unit/i18n/complianceInventory.test.ts tests/integration/i18n/fallbackDefectSignal.test.tsx
npx vitest run tests/unit/features/payments/paymentsWorkflowLocalization.test.tsx tests/integration/i18n/dashboardWorkflowStates.test.tsx tests/integration/i18n/taskGuidanceStates.test.tsx tests/unit/features/dashboard/QuickToolsBar.test.tsx tests/integration/features/dashboard/QuickToolsFlow.test.tsx tests/unit/acceptance-center/acceptance-gating.test.ts
npm run validate
```

### Latest verified results
- Governance and release-readiness suites: **3 files passed, 6 tests passed**
- Workflow localization suites: **6 files passed, 9 tests passed**
- Full frontend validation: **exit 0**, with unit/integration/performance suites passing and production build emitted successfully

> Note: Vitest may print `--localstorage-file` warnings in this environment; these warnings were non-blocking and did not affect pass/fail outcomes.
