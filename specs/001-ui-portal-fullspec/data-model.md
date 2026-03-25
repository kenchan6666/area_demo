# Phase 1 Data Model - UI Design and Web Portal Full Layout

## 1. PortalLayoutProfile
- Purpose: Defines responsive structural layout rules by viewport and role.
- Fields:
  - id (string, required)
  - roleType (enum: owner, contractor, cs_lawyer, admin)
  - viewportMode (enum: mobile, tablet, desktop)
  - regions (object, required): topNav, sideNav, content, quickTools, footer visibility and dimensions
  - spacingRules (object, required): padding, gutter, maxContentWidth
  - navigationPattern (enum: side_menu, tab_bar, collapsed_side_menu)
  - createdAt (datetime)
  - updatedAt (datetime)
- Validation rules:
  - desktop must include topNav, sideNav, content, and footer.
  - mobile must define a single-column content mode.
  - maxContentWidth must be <= 1200.
- Relationships:
  - one-to-many with RoleVisibilityRule.

## 2. RoleVisibilityRule
- Purpose: Canonical role/scope visibility and action behavior contract.
- Fields:
  - id (string, required)
  - roleType (enum: owner, contractor, cs_lawyer, admin)
  - accountRiskState (enum: normal, orange, red)
  - verificationState (enum: pending, verified, rejected)
  - scopeType (enum: assigned_project, organization, regional, platform)
  - targetType (enum: route, module, action, field)
  - targetKey (string, required)
  - behavior (enum: visible, hidden, disabled, read_only, forbidden)
  - reasonCode (string, optional)
- Validation rules:
  - each targetKey must have exactly one resolved behavior per role/scope state.
  - red-risk contractor rules must hide quote/accept actions.
- Relationships:
  - many-to-one with PortalLayoutProfile.

## 3. RiskStateIndicator
- Purpose: Captures risk status semantics and UI warning behavior.
- Fields:
  - id (string, required)
  - contextType (enum: budget, timeline, contractor_profile, dashboard)
  - status (enum: safe, warning, critical)
  - thresholdType (enum: budget_variance, delay_days, quality_issue)
  - thresholdValue (number, required)
  - displayStyle (object): color token, icon token, animation token
  - messageKey (string, required)
- Validation rules:
  - threshold boundaries must be deterministic for exact cutoff values.
  - status to color mapping must be one-to-one.
- State transitions:
  - safe -> warning -> critical when threshold crosses configured boundaries.
  - critical -> warning -> safe only after recalculated metrics satisfy lower thresholds.

## 4. ToolStateRecord
- Purpose: Tracks operational state for core portal tools.
- Fields:
  - id (string, required)
  - projectId (string, required)
  - toolType (enum: floor_plan, gantt, budget, acceptance)
  - status (enum: draft, active, locked, pending_review, completed)
  - lockReason (string, optional)
  - warningFlags (string[], optional)
  - lastUpdatedByRole (enum: owner, contractor, cs_lawyer, admin)
  - updatedAt (datetime)
- Validation rules:
  - budget status locked requires lockReason.
  - acceptance pending_review requires evidence linkage.
- State transitions:
  - draft -> active -> pending_review -> completed
  - active -> locked for budget-protection scenarios.

## 5. EvidenceArtifact
- Purpose: Represents tamper-proof evidence payloads and metadata cues.
- Fields:
  - id (string, required)
  - artifactType (enum: contract, progress_photo, chat_record, pdf_export)
  - projectId (string, required)
  - sourceRecordId (string, required)
  - integrityHash (string, required)
  - timestamp (datetime, required)
  - admissibilityFlag (boolean, required)
  - retentionUntil (date, required)
  - maskingProfileId (string, optional)
  - exportStatus (enum: available, queued, failed)
- Validation rules:
  - integrityHash and timestamp are mandatory before marker display.
  - retentionUntil must be >= record date + 7 years.
- State transitions:
  - available -> queued -> available for export refresh cycles.
  - any -> failed if metadata generation fails.

## 6. LocalizationProfile
- Purpose: Defines language behavior and legal-copy constraints.
- Fields:
  - id (string, required)
  - defaultLocale (enum: zh-HK)
  - enabledLocales (set: zh-HK, en, zh-CN)
  - legalCopyLocale (enum: zh-HK)
  - nonLegalLocalePolicy (enum: configured_context_only)
  - terminologySetVersion (string)
- Validation rules:
  - legalCopyLocale must always be zh-HK.
  - enabledLocales must include zh-HK.
- Relationships:
  - referenced by view-level rendering and content loading contracts.

## 7. SessionSecurityPolicy
- Purpose: Defines idle timeout and re-authentication behavior for protected UI.
- Fields:
  - id (string, required)
  - idleTimeoutMinutes (number, required, fixed: 30)
  - warningLeadSeconds (number, optional)
  - protectedActionList (string[], required)
  - reauthRequired (boolean, required)
- Validation rules:
  - idleTimeoutMinutes must equal 30 for this feature.
  - protectedActionList must not be empty.
- State transitions:
  - active -> idle_warning -> expired -> reauthenticated -> active.
