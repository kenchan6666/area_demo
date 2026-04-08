# Contract Interface Specification - Unified Profile Center (Frontend Mock)

## Scope
Defines frontend-consumed mock interfaces for unified profile management, role extension editing, verification workflows, trust badge governance, security/notification preferences, linked records, admin operations, and immutable audit visibility.

## Route Groups Alignment
- profile
- role-profiles
- verification
- security
- notifications
- linked-records
- admin-users
- admin-verification
- admin-roles
- admin-compliance
- admin-audit
- admin-cases

Base path target for future integration: /api/v1

## 1. Get Profile Center Workspace
- Interface: getProfileCenterWorkspace(userId)
- Output:
  - userProfile: UserProfile
  - roleExtensions: RoleExtensionProfile[]
  - trustBadge: TrustBadgeState
  - completeness:
    - overallPercent: number
    - missingItems: string[]
  - linkedRecordsSummary:
    - total: number
    - byType: Record<string, number>

## 2. Update Shared Profile
- Interface: updateUserProfile(userId, payload)
- Input payload:
  - displayName?: string
  - legalName?: string
  - mobile?: string
  - avatarUrl?: string
  - locale?: string
  - timezone?: string
  - version: number
- Output:
  - userProfile: UserProfile
  - completenessPercent: number
- Behavior contract:
  - stale version returns profile_conflict_version_mismatch.
  - soft-deleted account returns profile_soft_deleted_restricted.

## 3. Upsert Role Extension Profile
- Interface: upsertRoleExtension(userId, roleCode, payload)
- Input payload:
  - extensionData: Record<string, unknown>
  - version: number
- Output:
  - roleExtension: RoleExtensionProfile
  - completionPercent: number
  - missingFields: string[]
- Behavior contract:
  - role validation failures return role_extension_validation_failed.
  - stale version returns profile_conflict_version_mismatch.

## 4. List Verification Cases
- Interface: listVerificationCases(userId)
- Output:
  - cases: VerificationCase[]
  - counts:
    - pending_review: number
    - escalated: number
    - resubmission_required: number

## 5. Submit Verification Case
- Interface: submitVerificationCase(userId, payload)
- Input payload:
  - caseType: identity | business | license | compliance
  - submittedItems: Array<{itemCode: string; evidenceRef: string; expiresAt?: datetime}>
- Output:
  - verificationCase: VerificationCase
  - escalationDueAt: datetime

## 6. Review Verification Case (Admin)
- Interface: reviewVerificationCase(caseId, adminId, payload)
- Input payload:
  - decision: approved | rejected | resubmission_required
  - reviewNote: string
- Output:
  - verificationCase: VerificationCase
- Behavior contract:
  - rejected and resubmission_required require non-empty reviewNote.

## 7. Trigger Verification Escalation Sweep
- Interface: runVerificationEscalationSweep(now)
- Output:
  - escalatedCaseIds: string[]
  - totalEscalated: number
- Behavior contract:
  - any pending_review case with no reviewer action for >=72 hours must be escalated.

## 8. Get Trust Badge State
- Interface: getTrustBadgeState(userId)
- Output:
  - trustBadge: TrustBadgeState

## 9. Request Trust Badge Override (Compliance Admin)
- Interface: requestTrustBadgeOverride(userId, adminId, payload)
- Input payload:
  - targetBadgeLevel: none | basic | verified | premium
  - reason: string
- Output:
  - overrideRequestId: string
  - status: pending_dual_confirmation

## 10. Confirm Trust Badge Override (Second Admin)
- Interface: confirmTrustBadgeOverride(overrideRequestId, adminId)
- Output:
  - trustBadge: TrustBadgeState
  - status: pending_dual_confirmation | applied
  - confirmations: Array<{adminId: string; confirmedAt: datetime}>
- Behavior contract:
  - same admin cannot both propose and confirm (trust_override_self_confirmation_blocked).

## 11. Get Security Preferences
- Interface: getSecurityPreferences(userId)
- Output:
  - securityPreferences: SecurityPreferenceSet

## 12. Update Security Preferences
- Interface: updateSecurityPreferences(userId, payload)
- Input payload:
  - mfaEnabled?: boolean
  - loginAlertEnabled?: boolean
  - deviceTrustEnabled?: boolean
  - sessionTimeoutMinutes?: number
- Output:
  - securityPreferences: SecurityPreferenceSet
  - auditEventId: string

## 13. Get Notification Preferences
- Interface: getNotificationPreferences(userId)
- Output:
  - notificationPreferences: NotificationPreferenceSet

## 14. Update Notification Preferences
- Interface: updateNotificationPreferences(userId, payload)
- Input payload:
  - channels: Array<{channel: email | sms | push | in_app; enabled: boolean}>
  - categoryPreferences: Array<{category: security | compliance | profile | marketing | operations; enabled: boolean}>
- Output:
  - notificationPreferences: NotificationPreferenceSet
- Behavior contract:
  - mandatory categories cannot be disabled (mandatory_notification_category_enforced).

## 15. List Linked Operational Records
- Interface: listLinkedRecords(userId, filters?)
- Input filters:
  - sourceType?: project | contract | payment | dispute | acceptance | support_case
  - status?: active | pending | closed | blocked
- Output:
  - records: LinkedOperationalRecord[]

## 16. Admin User Directory Search
- Interface: searchUsersByAdmin(payload)
- Input payload:
  - query?: string
  - roles?: string[]
  - verificationStatus?: string[]
  - accountStatus?: string[]
  - trustStatus?: string[]
  - page: number
  - pageSize: number
- Output:
  - users: UserProfile[]
  - total: number

## 17. Admin Case Upsert
- Interface: upsertAdminCase(caseIdOrNull, adminId, payload)
- Input payload:
  - caseType: profile_review | verification_review | trust_override | compliance_escalation | account_status_action
  - userProfileId: string
  - status: open | in_review | pending_confirmation | resolved | closed
  - note?: string
- Output:
  - adminCase: AdminCaseRecord

## 18. Account Status Action (Admin)
- Interface: applyAccountStatusAction(userId, adminId, payload)
- Input payload:
  - targetStatus: active | suspended | restricted | soft_deleted
  - reason: string
- Output:
  - userProfile: UserProfile
  - auditEventId: string

## 19. Process Deletion Request
- Interface: processDeletionRequest(userId, actorId)
- Output:
  - userProfile: UserProfile (profileStatus=soft_deleted)
  - retention:
    - retentionYears: 7
    - accessRestriction: compliance_and_audit_roles_only
- Behavior contract:
  - request must complete with soft-delete state transition and no hard-delete in this phase.

## 20. List Audit Events
- Interface: listAuditEvents(payload)
- Input payload:
  - targetType?: string
  - targetId?: string
  - actorId?: string
  - fromDate?: date
  - toDate?: date
  - page: number
  - pageSize: number
- Output:
  - events: AuditEvent[]
  - total: number

## 21. Error Contract
- Standard error shape:
  - code: string
  - message: string
  - userHint: string

- Required codes:
  - profile_conflict_version_mismatch
  - profile_soft_deleted_restricted
  - role_extension_validation_failed
  - verification_review_note_required
  - verification_auto_escalation_required
  - trust_override_dual_confirmation_required
  - trust_override_self_confirmation_blocked
  - mandatory_notification_category_enforced
  - account_action_permission_denied
  - retention_access_restricted
  - immutable_audit_violation
