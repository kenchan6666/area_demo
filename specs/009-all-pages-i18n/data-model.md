# Data Model - Portal-Wide Internationalization Coverage

## 1. LanguagePreference
Owner-selected locale preference for non-legal UI.

### Fields
- ownerId: string
- locale: zh-HK | en | zh-CN
- source: profile_settings | default_policy
- persistedKey: owner.locale
- updatedAt: datetime

### Validation Rules
- locale must be one of supported values.
- invalid or missing persisted locale resolves to zh-HK.

## 2. SupportedLocaleSet
Canonical locale metadata consumed by selector and policy checks.

### Fields
- locales: Array<{ code: zh-HK | en | zh-CN; selectorLabel: 繁 | EN | 简; enabled: boolean }>
- defaultLocale: zh-HK

### Validation Rules
- selector labels are locale-invariant and unique.
- defaultLocale must be in locales.

## 3. LocalizationMessageEntry
Per-key localized variants for non-legal UI text.

### Fields
- key: string
- domain: shell | dashboard | area-calculation | budget | progress | contracts | acceptance | payments | evidence | profile | support | shared-component
- zhHK: string
- en: string
- zhCN: string
- reviewStatus: draft | reviewed | approved
- reviewedBy: string | null
- reviewedAt: datetime | null

### Validation Rules
- all release-bound keys must have non-empty values for zhHK/en/zhCN.
- release-bound keys must be `approved`.

## 4. ComplianceSensitiveCopyEntry
Centralized zh-HK-only legal/compliance wording inventory.

### Fields
- key: string
- zhHKText: string
- appliesTo: string[]
- policyTag: legal | contractual | regulatory
- version: string
- owner: string
- updatedAt: datetime

### Validation Rules
- entries are zh-HK only and must not be overridden by selected locale.
- each rendered compliance-sensitive string must map to one inventory key.

## 5. LocalizedSurfaceCoverage
Traceability matrix for owner-facing route/component localization readiness.

### Fields
- surfaceId: string
- surfaceType: route | component | state
- routeOrComponent: string
- requiresLocalization: boolean
- coverageStatus: not_started | in_progress | complete | blocked
- missingKeys: string[]
- lastVerifiedAt: datetime | null

### Validation Rules
- all owner-facing routes/components in scope must exist in coverage inventory.
- release readiness requires `complete` or approved exception.

## 6. LocalizationFallbackEvent
Defect signal when selected locale is missing a non-legal key.

### Fields
- key: string
- requestedLocale: zh-HK | en | zh-CN
- fallbackLocale: zh-HK
- routeContext: string
- componentContext: string | null
- occurredAt: datetime
- defectStatus: open | triaged | resolved

### Validation Rules
- fallbackLocale is always zh-HK.
- each event must be triageable with key + route context.

## Relationships
- LanguagePreference 1:1 SupportedLocaleSet (selection constrained by set)
- LocalizationMessageEntry N:1 SupportedLocaleSet
- ComplianceSensitiveCopyEntry N:1 LocalizedSurfaceCoverage (via key usage mapping)
- LocalizedSurfaceCoverage 1:N LocalizationMessageEntry (coverage by keys)
- LocalizationFallbackEvent N:1 LocalizationMessageEntry

## State Transitions

### LocalizationMessageEntry reviewStatus
- draft -> reviewed
- reviewed -> approved
- approved -> draft (content changed and requires re-review)

### LocalizedSurfaceCoverage coverageStatus
- not_started -> in_progress
- in_progress -> complete
- in_progress -> blocked
- blocked -> in_progress

### LocalizationFallbackEvent defectStatus
- open -> triaged
- triaged -> resolved
