import type {
  AdminCaseRecord,
  AuditEvent,
  LinkedOperationalRecord,
  NotificationCategory,
  NotificationPreferenceSet,
  ProfileCenterWorkspace,
  ProfileRoleCode,
  RoleExtensionProfile,
  SecurityPreferenceSet,
  TrustBadgeLevel,
  TrustBadgeState,
  UserProfile,
  VerificationCase,
  VerificationCaseType,
  VerificationStatus,
} from '../types/profileCenter.types'

export const profileCenterRouteGroups = [
  'profile',
  'role-profiles',
  'verification',
  'security',
  'notifications',
  'linked-records',
  'admin-users',
  'admin-verification',
  'admin-roles',
  'admin-compliance',
  'admin-audit',
  'admin-cases',
] as const

export const profileCenterErrorCodes = {
  profileConflictVersionMismatch: 'profile_conflict_version_mismatch',
  profileSoftDeletedRestricted: 'profile_soft_deleted_restricted',
  roleExtensionValidationFailed: 'role_extension_validation_failed',
  verificationReviewNoteRequired: 'verification_review_note_required',
  verificationAutoEscalationRequired: 'verification_auto_escalation_required',
  trustOverrideDualConfirmationRequired: 'trust_override_dual_confirmation_required',
  trustOverrideSelfConfirmationBlocked: 'trust_override_self_confirmation_blocked',
  mandatoryNotificationCategoryEnforced: 'mandatory_notification_category_enforced',
  accountActionPermissionDenied: 'account_action_permission_denied',
  retentionAccessRestricted: 'retention_access_restricted',
  immutableAuditViolation: 'immutable_audit_violation',
} as const

export const profileCenterContractConfig = {
  basePath: '/api/v1',
  escalationHours: 72,
  retentionYears: 7,
  routeGroups: profileCenterRouteGroups,
  requiredErrorCodes: Object.values(profileCenterErrorCodes),
  mandatoryNotificationCategories: ['security', 'compliance'] as NotificationCategory[],
} as const

export const profileCenterPayloadExamples = {
  updateUserProfile: {
    displayName: 'Chan Ho Ming',
    mobile: '+85291234567',
    locale: 'zh-HK',
    timezone: 'Asia/Hong_Kong',
    version: 3,
  },
  upsertRoleExtension: {
    extensionData: {
      organizationName: 'Harbour Property Services',
      serviceHotline: '+85223334444',
    },
    version: 1,
  },
  submitVerificationCase: {
    caseType: 'business',
    submittedItems: [{ itemCode: 'business-registration', evidenceRef: 'file-br-001' }],
  },
  updateNotificationPreferences: {
    channels: [
      { channel: 'email', enabled: true },
      { channel: 'sms', enabled: true },
      { channel: 'push', enabled: false },
      { channel: 'in_app', enabled: true },
    ],
    categoryPreferences: [
      { category: 'security', enabled: true },
      { category: 'compliance', enabled: true },
      { category: 'profile', enabled: true },
      { category: 'marketing', enabled: false },
      { category: 'operations', enabled: true },
    ],
  },
} as const

export interface GetProfileCenterWorkspaceResponse {
  userProfile: UserProfile
  roleExtensions: RoleExtensionProfile[]
  trustBadge: TrustBadgeState
  completeness: {
    overallPercent: number
    missingItems: string[]
  }
  linkedRecordsSummary: {
    total: number
    byType: Record<string, number>
  }
}

export interface UpdateUserProfilePayload {
  displayName?: string
  legalName?: string | null
  mobile?: string
  avatarUrl?: string | null
  locale?: string
  timezone?: string
  version: number
}

export interface UpsertRoleExtensionPayload {
  extensionData: Record<string, unknown>
  version: number
}

export interface SubmitVerificationCasePayload {
  caseType: VerificationCaseType
  submittedItems: Array<{ itemCode: string; evidenceRef: string; expiresAt?: string }>
}

export interface ReviewVerificationCasePayload {
  decision: Extract<VerificationStatus, 'approved' | 'rejected' | 'resubmission_required'>
  reviewNote: string
}

export interface RequestTrustBadgeOverridePayload {
  targetBadgeLevel: TrustBadgeLevel
  reason: string
}

export interface UpdateSecurityPreferencesPayload {
  mfaEnabled?: boolean
  loginAlertEnabled?: boolean
  deviceTrustEnabled?: boolean
  sessionTimeoutMinutes?: number
}

export interface UpdateNotificationPreferencesPayload {
  channels: NotificationPreferenceSet['channels']
  categoryPreferences: NotificationPreferenceSet['categoryPreferences']
}

export interface SearchUsersByAdminPayload {
  query?: string
  roles?: ProfileRoleCode[]
  verificationStatus?: VerificationStatus[]
  accountStatus?: UserProfile['profileStatus'][]
  trustStatus?: TrustBadgeState['eligibilityStatus'][]
  page: number
  pageSize: number
}

export interface UpsertAdminCasePayload {
  caseType: AdminCaseRecord['caseType']
  userProfileId: string
  status: AdminCaseRecord['status']
  note?: string
}

export interface ApplyAccountStatusActionPayload {
  targetStatus: UserProfile['profileStatus']
  reason: string
}

export interface ProcessDeletionRequestResponse {
  userProfile: UserProfile
  retention: {
    retentionYears: 7
    accessRestriction: 'compliance_and_audit_roles_only'
  }
}

export interface SearchUsersByAdminResponse {
  users: UserProfile[]
  total: number
}

export interface ListAuditEventsResponse {
  events: AuditEvent[]
  total: number
}

export interface LinkedRecordsResponse {
  records: LinkedOperationalRecord[]
}

export type ProfileCenterServiceWorkspace = ProfileCenterWorkspace
export type SecurityPreferencesResponse = SecurityPreferenceSet
export type NotificationPreferencesResponse = NotificationPreferenceSet
export type VerificationCasesResponse = VerificationCase[]