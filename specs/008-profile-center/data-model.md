# Data Model - Unified Profile Center

## 1. UserProfile
Shared account identity and lifecycle envelope.

### Fields
- id: string
- accountId: string
- displayName: string
- legalName: string | null
- email: string
- mobile: string
- avatarUrl: string | null
- locale: string
- timezone: string
- profileStatus: active | suspended | restricted | soft_deleted
- completenessPercent: number
- retentionUntil: date | null
- deletedAt: datetime | null
- createdAt: datetime
- updatedAt: datetime
- version: number

### Validation Rules
- email and mobile must meet format and uniqueness constraints for active accounts.
- completenessPercent must be between 0 and 100.
- soft_deleted profiles must not allow normal user edit actions.
- version must increment on every successful profile update.

## 2. RoleExtensionProfile
Role-scoped profile details attached to one account.

### Fields
- id: string
- userProfileId: string
- roleCode: homeowner | contractor | subcontractor | supplier | designer | inspector | legal-reviewer | property-manager | building-management-office | procurement-officer | finance-officer | support-agent | compliance-officer | project-manager | site-supervisor | super_admin | operations_admin | verification_admin | compliance_admin | support_admin | finance_admin
- extensionData: record<string, unknown>
- requiredFields: string[]
- completionPercent: number
- validationStatus: valid | invalid | incomplete
- updatedAt: datetime
- version: number

### Validation Rules
- one account can have many role extensions but at most one extension per roleCode.
- required field checks are role-dependent and must produce machine-readable missing field codes.
- stale version updates must be rejected.

## 3. VerificationCase
Verification submission and review workflow object.

### Fields
- id: string
- userProfileId: string
- caseType: identity | business | license | compliance
- submittedItems: Array<{itemCode: string; evidenceRef: string; expiresAt?: datetime}>
- status: pending_review | approved | rejected | resubmission_required | escalated
- reviewerId: string | null
- reviewNote: string | null
- submittedAt: datetime
- reviewedAt: datetime | null
- escalationDueAt: datetime
- escalatedAt: datetime | null
- updatedAt: datetime

### Validation Rules
- pending_review cases auto-escalate when now >= escalationDueAt and no reviewer action exists.
- rejected or resubmission_required statuses require reviewer note.
- evidence expiration must trigger remediation requirement.

## 4. TrustBadgeState
Trust visibility and governance state for a user account.

### Fields
- id: string
- userProfileId: string
- badgeLevel: none | basic | verified | premium
- visibilityStatus: visible | hidden
- eligibilityStatus: eligible | ineligible | review_required
- eligibilityReasons: string[]
- overrideStatus: none | pending_dual_confirmation | applied
- overrideRequestId: string | null
- updatedAt: datetime

### Validation Rules
- visibilityStatus must align with eligibility unless a valid override is applied.
- override requires dual admin approval and cannot be self-confirmed.

## 5. SecurityPreferenceSet
Security controls and high-risk handling options.

### Fields
- id: string
- userProfileId: string
- mfaEnabled: boolean
- loginAlertEnabled: boolean
- deviceTrustEnabled: boolean
- sessionTimeoutMinutes: number
- highRiskAlertRequired: boolean
- updatedAt: datetime

### Validation Rules
- sessionTimeoutMinutes must be within policy bounds.
- highRiskAlertRequired cannot be disabled by end user if policy mandates delivery.

## 6. NotificationPreferenceSet
User communication preferences by event and channel.

### Fields
- id: string
- userProfileId: string
- channels: Array<{channel: email | sms | push | in_app; enabled: boolean}>
- categoryPreferences: Array<{category: security | compliance | profile | marketing | operations; enabled: boolean}>
- mandatoryCategories: string[]
- updatedAt: datetime

### Validation Rules
- mandatoryCategories must always remain enabled in effective delivery policy.
- at least one reachable channel must exist for mandatory categories.

## 7. LinkedOperationalRecord
Read-only linkage summary for cross-feature operational context.

### Fields
- id: string
- userProfileId: string
- sourceType: project | contract | payment | dispute | acceptance | support_case
- sourceId: string
- status: active | pending | closed | blocked
- summary: string
- lastUpdatedAt: datetime

### Validation Rules
- linkage records are references only and cannot mutate source data.
- soft-deleted accounts may still display allowed historical summaries per policy.

## 8. AdminCaseRecord
Administrative review, escalation, and control action record.

### Fields
- id: string
- userProfileId: string
- caseType: profile_review | verification_review | trust_override | compliance_escalation | account_status_action
- status: open | in_review | pending_confirmation | resolved | closed
- assignedAdminId: string | null
- notes: Array<{noteId: string; authorId: string; content: string; createdAt: datetime}>
- escalationLevel: none | l1 | l2 | l3
- createdAt: datetime
- updatedAt: datetime

### Validation Rules
- high-impact actions require reason capture.
- trust_override cases require dual distinct admin approvals.

## 9. AuditEvent
Immutable event record for governance and evidence trails.

### Fields
- id: string
- actorId: string
- actorRole: string
- actionType: string
- targetType: string
- targetId: string
- reason: string | null
- metadata: record<string, unknown>
- createdAt: datetime
- retentionUntil: date

### Validation Rules
- audit events are append-only and cannot be edited or deleted in normal workflow.
- retentionUntil must satisfy 7-year retention window from relevant activity anchor.

## Relationships
- UserProfile 1:N RoleExtensionProfile
- UserProfile 1:N VerificationCase
- UserProfile 1:1 TrustBadgeState
- UserProfile 1:1 SecurityPreferenceSet
- UserProfile 1:1 NotificationPreferenceSet
- UserProfile 1:N LinkedOperationalRecord
- UserProfile 1:N AdminCaseRecord
- UserProfile 1:N AuditEvent
- AdminCaseRecord 1:N AuditEvent (action trail)

## State Transitions

### VerificationCase status
- pending_review -> approved
- pending_review -> rejected
- pending_review -> resubmission_required
- pending_review -> escalated (after 72 hours no reviewer action)
- resubmission_required -> pending_review (after user resubmission)
- escalated -> approved | rejected | resubmission_required

### TrustBadgeState overrideStatus
- none -> pending_dual_confirmation (override proposed by compliance_admin)
- pending_dual_confirmation -> applied (second authorized admin confirms)
- applied -> none (override revoked by authorized policy action)

### UserProfile profileStatus
- active -> suspended | restricted | soft_deleted
- suspended -> active | restricted
- restricted -> active | suspended
- soft_deleted -> soft_deleted (terminal for end-user access in this phase)
