# Route and Component Localization Coverage Matrix

**Feature**: Portal-Wide Internationalization Coverage  
**Created**: 2026-04-04  
**Last Verified**: 2026-04-04

## Owner-Facing Routes

| Surface ID | Type | Route / Component | Requires Localization | Coverage Status | Missing Keys | Last Verified |
|---|---|---|---|---|---|---|
| route-dashboard | route | `/dashboard` | yes | complete | none | 2026-04-04 |
| route-area-calculation | route | `/area-calculation` | yes | complete | none | 2026-04-04 |
| route-budget | route | `/budget` | yes | complete | none | 2026-04-04 |
| route-progress | route | `/progress` | yes | complete | none | 2026-04-04 |
| route-contracts | route | `/contracts` | yes | complete | none | 2026-04-04 |
| route-acceptance | route | `/acceptance` | yes | complete | none | 2026-04-04 |
| route-payments | route | `/payments` | yes | complete | none | 2026-04-04 |
| route-evidence | route | `/evidence` | yes | complete | none | 2026-04-04 |
| route-profile | route | `/profile` | yes | complete | none | 2026-04-04 |
| route-verification-center | route | `/verification-center` | yes | complete | none | 2026-04-04 |
| route-support | route | `/support` | yes | complete | none (catalog-backed placeholder copy) | 2026-04-04 |

## Shared Components and UI States

| Surface ID | Type | Route / Component | Requires Localization | Coverage Status | Missing Keys | Last Verified |
|---|---|---|---|---|---|---|
| component-role-navigation | component | `RoleNavigation` | yes | complete | none | 2026-04-04 |
| component-quick-tools-rail | component | `QuickToolsRail` | yes | complete | none | 2026-04-04 |
| component-mobile-modal | component | `MobileModal` | yes | complete | none | 2026-04-04 |
| component-mobile-tab-nav | component | `MobileTabNav` | yes | complete | none | 2026-04-04 |
| state-loading-empty-error | state | owner workflow states | yes | complete | none | 2026-04-04 |
| state-compliance-copy | state | compliance-sensitive zh-HK copy | yes | complete | none | 2026-04-04 |

## Compliance-Sensitive Inventory Mapping

| Inventory Key | Locked Locale | Rendered Surface | Source File | Status |
|---|---|---|---|---|
| `sessionExpiredTitle` | `zh-HK` | session timeout / protected action access-denied reasons | `Frontend/src/features/access-control/forbiddenReasons.ts` | verified |
| `accessDeniedTitle` | `zh-HK` | forbidden access reasons across role/scope denial surfaces | `Frontend/src/features/access-control/forbiddenReasons.ts` | verified |
| `contractManagementDisclaimer` | `zh-HK` | contract-management disclaimer banner | `Frontend/src/features/contract-management/components/LegalDisclaimer.tsx` | verified |

## Notes

- `Coverage Status` has been advanced to `complete` for all owner-scoped routes and shared components in this rollout.
- Compliance-sensitive copy remains locked to `zh-HK` through `resolveComplianceCopy()` and is audited separately from the general UI catalog.
