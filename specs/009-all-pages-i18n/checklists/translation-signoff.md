# Translation Sign-Off Checklist

**Feature**: Portal-Wide Internationalization Coverage  
**Created**: 2026-04-04  
**Last Verified**: 2026-04-04

## Review Policy

- Human-reviewed translations are required for all user-visible non-legal release strings.
- Machine-generated drafts are allowed during authoring but must not ship without review.
- Compliance-sensitive copy remains managed in the centralized zh-HK inventory.

## Release Sign-Off Table

| Domain | Reviewer | Review Status | Pending Keys | Approved At | Notes |
|---|---|---|---|---|---|
| shell | product-i18n | approved | 0 | 2026-04-04 | Navbar, sidebar, footer, locale selector, and shared shell verified |
| dashboard | product-i18n | approved | 0 | 2026-04-04 | Owner dashboard cards, quick tools, and risk messaging localized |
| budget | product-i18n | approved | 0 | 2026-04-04 | Budget entry states, room types, and summary cards localized |
| progress | product-i18n | approved | 0 | 2026-04-04 | Timeline, delay alerts, check-in flow, and guidance panels verified |
| contracts | product-i18n + product-compliance | approved | 0 | 2026-04-04 | Contract surfaces verified; legal disclaimer remains zh-HK locked |
| acceptance | product-i18n | approved | 0 | 2026-04-04 | Acceptance dashboard, inspection, retention, and signature panels localized |
| payments | product-i18n | approved | 0 | 2026-04-04 | Payment method, milestone, release, dispute, and evidence export surfaces localized |
| evidence | product-i18n | approved | 0 | 2026-04-04 | Evidence/export labels and compliance copy verified |
| profile | product-i18n | approved | 0 | 2026-04-04 | Profile center, settings, and verification routes validated across all locales |
| support | product-i18n | approved | 0 | 2026-04-04 | Support-center placeholder copy covered by feature catalog and shell checks |

## Compliance Inventory Audit

| Inventory Version | Owner | Audit Status | Verified At | Notes |
|---|---|---|---|---|
| 2026.04.04 | product-compliance | verified | 2026-04-04 | `sessionExpiredTitle`, `accessDeniedTitle`, and `contractManagementDisclaimer` mapped to rendered surfaces and locked to zh-HK |

## Contract Parity Evidence

- `npx vitest run tests/unit/i18n/messagesCoverage.test.ts tests/unit/i18n/complianceInventory.test.ts tests/integration/i18n/fallbackDefectSignal.test.tsx`
  - **Result**: 3 files passed, 6 tests passed
- `npx vitest run tests/integration/contracts/localization.contract.test.ts tests/integration/i18n/ownerLocaleJourney.test.tsx tests/integration/i18n/localePersistence.test.tsx`
  - **Result**: contract and locale-persistence behavior verified during rollout validation on 2026-04-04
