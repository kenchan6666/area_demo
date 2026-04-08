import { profileCenterContractConfig, profileCenterErrorCodes } from './contracts'
import type {
  NotificationCategory,
  NotificationPreferenceSet,
  ProfileRoleCode,
  TrustBadgeState,
  UserProfile,
  VerificationCase,
} from '../types/profileCenter.types'

const privilegedAdminRoles: ProfileRoleCode[] = [
  'super_admin',
  'operations_admin',
  'verification_admin',
  'compliance_admin',
  'support_admin',
  'finance_admin',
]

export function computeRetentionUntil(anchorIso: string, retentionYears = profileCenterContractConfig.retentionYears): string {
  const anchor = new Date(anchorIso)
  return new Date(Date.UTC(anchor.getUTCFullYear() + retentionYears, anchor.getUTCMonth(), anchor.getUTCDate()))
    .toISOString()
    .slice(0, 10)
}

export function shouldEscalateVerificationCase(caseRecord: VerificationCase, nowIso: string): boolean {
  if (caseRecord.status !== 'pending_review') {
    return false
  }

  return new Date(nowIso).getTime() >= new Date(caseRecord.escalationDueAt).getTime()
}

export function ensureReviewNoteRequired(decision: 'approved' | 'rejected' | 'resubmission_required', reviewNote: string): void {
  if ((decision === 'rejected' || decision === 'resubmission_required') && reviewNote.trim().length === 0) {
    throw new Error(profileCenterErrorCodes.verificationReviewNoteRequired)
  }
}

export function ensureNotSoftDeleted(profile: UserProfile): void {
  if (profile.profileStatus === 'soft_deleted') {
    throw new Error(profileCenterErrorCodes.profileSoftDeletedRestricted)
  }
}

export function ensureMandatoryNotificationCategories(preferences: NotificationPreferenceSet): NotificationPreferenceSet {
  const normalized = preferences.categoryPreferences.map((item) => {
    if (preferences.mandatoryCategories.includes(item.category)) {
      return { ...item, enabled: true }
    }

    return item
  })

  return {
    ...preferences,
    categoryPreferences: normalized,
  }
}

export function canAdminAct(actorRole: ProfileRoleCode): boolean {
  return privilegedAdminRoles.includes(actorRole)
}

export function ensureAdminPermission(actorRole: ProfileRoleCode): void {
  if (!canAdminAct(actorRole)) {
    throw new Error(profileCenterErrorCodes.accountActionPermissionDenied)
  }
}

export function ensureTrustOverrideRequestor(actorRole: ProfileRoleCode): void {
  if (actorRole !== 'compliance_admin') {
    throw new Error(profileCenterErrorCodes.trustOverrideDualConfirmationRequired)
  }
}

export function ensureDistinctTrustOverrideApprover(requestedByAdminId: string, confirmingAdminId: string): void {
  if (requestedByAdminId === confirmingAdminId) {
    throw new Error(profileCenterErrorCodes.trustOverrideSelfConfirmationBlocked)
  }
}

export function trustBadgeNeedsVisibilityCorrection(trustBadge: TrustBadgeState): boolean {
  return trustBadge.eligibilityStatus !== 'eligible' && trustBadge.visibilityStatus === 'visible'
}

export function getMandatoryNotificationCategories(): NotificationCategory[] {
  return [...profileCenterContractConfig.mandatoryNotificationCategories]
}