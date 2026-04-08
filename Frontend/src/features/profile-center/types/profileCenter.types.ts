export type ProfileRoleCode =
  | 'homeowner'
  | 'contractor'
  | 'subcontractor'
  | 'supplier'
  | 'designer'
  | 'inspector'
  | 'legal-reviewer'
  | 'property-manager'
  | 'building-management-office'
  | 'procurement-officer'
  | 'finance-officer'
  | 'support-agent'
  | 'compliance-officer'
  | 'project-manager'
  | 'site-supervisor'
  | 'super_admin'
  | 'operations_admin'
  | 'verification_admin'
  | 'compliance_admin'
  | 'support_admin'
  | 'finance_admin'

export type ProfileStatus = 'active' | 'suspended' | 'restricted' | 'soft_deleted'
export type RoleExtensionValidationStatus = 'valid' | 'invalid' | 'incomplete'
export type VerificationCaseType = 'identity' | 'business' | 'license' | 'compliance'
export type VerificationStatus = 'pending_review' | 'approved' | 'rejected' | 'resubmission_required' | 'escalated'
export type TrustBadgeLevel = 'none' | 'basic' | 'verified' | 'premium'
export type TrustVisibilityStatus = 'visible' | 'hidden'
export type TrustEligibilityStatus = 'eligible' | 'ineligible' | 'review_required'
export type TrustOverrideStatus = 'none' | 'pending_dual_confirmation' | 'applied'
export type NotificationChannel = 'email' | 'sms' | 'push' | 'in_app'
export type NotificationCategory = 'security' | 'compliance' | 'profile' | 'marketing' | 'operations'
export type LinkedRecordSourceType = 'project' | 'contract' | 'payment' | 'dispute' | 'acceptance' | 'support_case'
export type LinkedRecordStatus = 'active' | 'pending' | 'closed' | 'blocked'
export type AdminCaseType =
  | 'profile_review'
  | 'verification_review'
  | 'trust_override'
  | 'compliance_escalation'
  | 'account_status_action'
export type AdminCaseStatus = 'open' | 'in_review' | 'pending_confirmation' | 'resolved' | 'closed'

export interface UserProfile {
  id: string
  accountId: string
  displayName: string
  legalName: string | null
  email: string
  mobile: string
  avatarUrl: string | null
  locale: string
  timezone: string
  profileStatus: ProfileStatus
  completenessPercent: number
  retentionUntil: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
  version: number
}

export interface RoleExtensionProfile {
  id: string
  userProfileId: string
  roleCode: ProfileRoleCode
  extensionData: Record<string, unknown>
  requiredFields: string[]
  completionPercent: number
  validationStatus: RoleExtensionValidationStatus
  updatedAt: string
  version: number
}

export interface VerificationSubmittedItem {
  itemCode: string
  evidenceRef: string
  expiresAt?: string
}

export interface VerificationCase {
  id: string
  userProfileId: string
  caseType: VerificationCaseType
  submittedItems: VerificationSubmittedItem[]
  status: VerificationStatus
  reviewerId: string | null
  reviewNote: string | null
  submittedAt: string
  reviewedAt: string | null
  escalationDueAt: string
  escalatedAt: string | null
  updatedAt: string
}

export interface TrustBadgeState {
  id: string
  userProfileId: string
  badgeLevel: TrustBadgeLevel
  visibilityStatus: TrustVisibilityStatus
  eligibilityStatus: TrustEligibilityStatus
  eligibilityReasons: string[]
  overrideStatus: TrustOverrideStatus
  overrideRequestId: string | null
  updatedAt: string
}

export interface SecurityPreferenceSet {
  id: string
  userProfileId: string
  mfaEnabled: boolean
  loginAlertEnabled: boolean
  deviceTrustEnabled: boolean
  sessionTimeoutMinutes: number
  highRiskAlertRequired: boolean
  updatedAt: string
}

export interface NotificationChannelPreference {
  channel: NotificationChannel
  enabled: boolean
}

export interface NotificationCategoryPreference {
  category: NotificationCategory
  enabled: boolean
}

export interface NotificationPreferenceSet {
  id: string
  userProfileId: string
  channels: NotificationChannelPreference[]
  categoryPreferences: NotificationCategoryPreference[]
  mandatoryCategories: NotificationCategory[]
  updatedAt: string
}

export interface LinkedOperationalRecord {
  id: string
  userProfileId: string
  sourceType: LinkedRecordSourceType
  sourceId: string
  status: LinkedRecordStatus
  summary: string
  lastUpdatedAt: string
}

export interface AdminCaseNote {
  noteId: string
  authorId: string
  content: string
  createdAt: string
}

export interface AdminCaseRecord {
  id: string
  userProfileId: string
  caseType: AdminCaseType
  status: AdminCaseStatus
  assignedAdminId: string | null
  notes: AdminCaseNote[]
  escalationLevel: 'none' | 'l1' | 'l2' | 'l3'
  createdAt: string
  updatedAt: string
}

export interface AuditEvent {
  id: string
  actorId: string
  actorRole: ProfileRoleCode | 'system'
  actionType: string
  targetType: string
  targetId: string
  reason: string | null
  metadata: Record<string, unknown>
  createdAt: string
  retentionUntil: string
}

export interface ProfileCenterWorkspace {
  userProfile: UserProfile
  roleExtensions: RoleExtensionProfile[]
  trustBadge: TrustBadgeState
  verificationCases: VerificationCase[]
  securityPreferences: SecurityPreferenceSet
  notificationPreferences: NotificationPreferenceSet
  linkedRecords: LinkedOperationalRecord[]
  adminCases: AdminCaseRecord[]
  auditEvents: AuditEvent[]
}

export interface ProfileCompletenessSummary {
  overallPercent: number
  missingItems: string[]
}