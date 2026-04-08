# Contract Interface Specification - Owner Portal Localization

## Scope
Defines frontend localization contracts for locale selection, message resolution, compliance-sensitive copy governance, fallback behavior, and coverage verification for owner-facing routes/components.

## Route Groups Alignment
- dashboard
- area-calculation
- budget
- progress
- contracts
- acceptance
- payments
- evidence
- profile
- verification-center
- support
- shared-components

Base path target for future integration: `/api/v1/localization` (optional future backend service; current phase remains frontend-first).

## 1. Get Locale Configuration
- Interface: `getLocaleConfig()`
- Output:
  - defaultLocale: zh-HK
  - supportedLocales: Array<{ code: zh-HK | en | zh-CN; selectorLabel: 繁 | EN | 简 }>
  - legalLockedLocale: zh-HK

## 2. Resolve Display Locale
- Interface: `resolveDisplayLocale(input)`
- Input payload:
  - requestedLocale?: string | null
  - isLegalCopy: boolean
- Output:
  - locale: zh-HK | en | zh-CN
- Behavior contract:
  - legal copy always resolves to zh-HK.
  - invalid locale falls back to zh-HK.

## 3. Persist Locale Preference
- Interface: `setLocalePreference(ownerId, locale)`
- Input payload:
  - ownerId: string
  - locale: zh-HK | en | zh-CN
- Output:
  - persistedLocale: zh-HK | en | zh-CN
  - storageKey: owner.locale

## 4. Resolve Non-Legal Message
- Interface: `resolveNonLegalMessage(key, requestedLocale, context)`
- Input payload:
  - key: string
  - requestedLocale: zh-HK | en | zh-CN
  - context: route/component identifier
- Output:
  - text: string
  - resolvedLocale: zh-HK | en | zh-CN
  - fallbackApplied: boolean
- Behavior contract:
  - if key exists for requested locale, return localized value.
  - if key missing for requested locale, return zh-HK value and set `fallbackApplied=true`.

## 5. Emit Localization Fallback Defect Signal
- Interface: `recordLocalizationFallback(event)`
- Input payload:
  - key: string
  - requestedLocale: zh-HK | en | zh-CN
  - fallbackLocale: zh-HK
  - routeContext: string
  - componentContext?: string
  - occurredAt: datetime
- Output:
  - defectId: string
  - status: open

## 6. Resolve Compliance-Sensitive Copy
- Interface: `resolveComplianceCopy(key)`
- Input payload:
  - key: string
- Output:
  - text: string
  - locale: zh-HK
  - inventoryVersion: string
- Behavior contract:
  - copy source must be centralized compliance inventory.
  - localized override is not allowed.

## 7. Validate Localization Coverage
- Interface: `getLocalizationCoverageReport(scope)`
- Input payload:
  - scope: owner-routes | shared-components | all
- Output:
  - surfaces: Array<{
      surfaceId: string
      surfaceType: route | component | state
      status: complete | in_progress | blocked
      missingKeys: string[]
    }>
  - totals:
    - totalSurfaces: number
    - completeSurfaces: number
    - blockedSurfaces: number

## 8. Translation Review Sign-Off
- Interface: `getTranslationReviewStatus(releaseTag)`
- Input payload:
  - releaseTag: string
- Output:
  - reviewedKeys: number
  - pendingKeys: number
  - reviewers: string[]
  - status: pass | fail
- Behavior contract:
  - release `status=pass` requires all release-bound non-legal keys to be human-reviewed.

## 9. Error Contract
- Standard error shape:
  - code: string
  - message: string
  - userHint: string

- Required codes:
  - locale_invalid_fallback_applied
  - locale_persistence_write_failed
  - message_key_not_found
  - compliance_inventory_key_missing
  - translation_review_incomplete
  - selector_label_invariant_violation
