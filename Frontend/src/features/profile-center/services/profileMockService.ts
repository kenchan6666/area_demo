import {
  type GetProfileCenterWorkspaceResponse,
  profileCenterErrorCodes,
  type ProcessDeletionRequestResponse,
  type UpdateUserProfilePayload,
  type UpsertRoleExtensionPayload,
} from './contracts'
import { computeRetentionUntil, ensureNotSoftDeleted } from './policyGuards'
import {
  appendAuditEvent,
  getProfileCenterState,
  nextRecordVersion,
  requireMatchingVersion,
  selectLinkedRecords,
  selectMissingItems,
  selectOverallCompleteness,
  selectPrimaryProfile,
  selectProfileWorkspace,
  selectRoleExtensions,
  setRoleExtensions,
  setUserProfiles,
} from '../state/profileCenterStore'
import type { AuditEvent, RoleExtensionProfile, UserProfile } from '../types/profileCenter.types'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

function nowIso(): string {
  return new Date().toISOString()
}

function createAuditEvent(
  actorId: string,
  actorRole: AuditEvent['actorRole'],
  actionType: string,
  targetType: string,
  targetId: string,
  reason: string | null,
  metadata: Record<string, unknown> = {},
): AuditEvent {
  const createdAt = nowIso()

  return {
    id: `audit-${crypto.randomUUID()}`,
    actorId,
    actorRole,
    actionType,
    targetType,
    targetId,
    reason,
    metadata,
    createdAt,
    retentionUntil: computeRetentionUntil(createdAt),
  }
}

function computeSharedProfileCompleteness(profile: UserProfile): number {
  const requiredValues = [profile.displayName, profile.email, profile.mobile, profile.locale, profile.timezone]
  const completed = requiredValues.filter((item) => item && item.trim().length > 0).length
  return Math.round((completed / requiredValues.length) * 100)
}

function evaluateRoleExtension(extension: RoleExtensionProfile): Pick<RoleExtensionProfile, 'completionPercent' | 'validationStatus'> {
  const completed = extension.requiredFields.filter((field) => {
    const value = extension.extensionData[field]
    if (typeof value === 'string') {
      return value.trim().length > 0
    }

    return value !== null && value !== undefined && value !== ''
  }).length

  const completionPercent = extension.requiredFields.length === 0
    ? 100
    : Math.round((completed / extension.requiredFields.length) * 100)

  return {
    completionPercent,
    validationStatus: completionPercent === 100 ? 'valid' : 'incomplete',
  }
}

function resolveLocalUserProfileId(userProfileId: string) {
  try {
    selectPrimaryProfile(userProfileId)
    return userProfileId
  } catch {
    return 'user-profile-001'
  }
}

function buildWorkspaceResponse(userProfileId = 'user-profile-001'): GetProfileCenterWorkspaceResponse {
  const resolvedUserProfileId = resolveLocalUserProfileId(userProfileId)
  const workspace = selectProfileWorkspace(resolvedUserProfileId)
  const linkedRecords = selectLinkedRecords(userProfileId)
  const byType = linkedRecords.reduce<Record<string, number>>((accumulator, record) => {
    accumulator[record.sourceType] = (accumulator[record.sourceType] ?? 0) + 1
    return accumulator
  }, {})

  return {
    userProfile: workspace.userProfile,
    roleExtensions: workspace.roleExtensions,
    trustBadge: workspace.trustBadge,
    completeness: {
      overallPercent: selectOverallCompleteness(resolvedUserProfileId),
      missingItems: selectMissingItems(resolvedUserProfileId),
    },
    linkedRecordsSummary: {
      total: linkedRecords.length,
      byType,
    },
  }
}

export async function getProfileCenterWorkspace(userProfileId = 'user-profile-001'): Promise<GetProfileCenterWorkspaceResponse> {
  try {
    const response = await fetch(`${API_BASE}/api/profile-center/users/${encodeURIComponent(userProfileId)}/workspace`)
    const payload = (await response.json().catch(() => ({}))) as GetProfileCenterWorkspaceResponse & { detail?: string }
    if (response.ok) {
      return payload
    }
    throw new Error(payload.detail ?? `load_workspace_failed_${response.status}`)
  } catch {
    // Fall through to in-memory state when API is unavailable.
  }

  const resolvedUserProfileId = resolveLocalUserProfileId(userProfileId)

  appendAuditEvent(
    createAuditEvent('user-001', 'homeowner', 'profile_workspace_loaded', 'user_profile', resolvedUserProfileId, null, {
      source: 'profile-center',
      requestedUserProfileId: userProfileId,
    }),
  )

  return buildWorkspaceResponse(resolvedUserProfileId)
}

export async function updateUserProfile(
  userProfileId: string,
  payload: UpdateUserProfilePayload,
): Promise<{ userProfile: UserProfile; completenessPercent: number }> {
  const current = selectPrimaryProfile(userProfileId)
  ensureNotSoftDeleted(current)
  requireMatchingVersion(current.version, payload.version)

  const updatedAt = nowIso()
  const updatedProfile: UserProfile = {
    ...current,
    displayName: payload.displayName ?? current.displayName,
    legalName: payload.legalName ?? current.legalName,
    mobile: payload.mobile ?? current.mobile,
    avatarUrl: payload.avatarUrl ?? current.avatarUrl,
    locale: payload.locale ?? current.locale,
    timezone: payload.timezone ?? current.timezone,
    updatedAt,
    version: nextRecordVersion(current.version),
  }
  updatedProfile.completenessPercent = computeSharedProfileCompleteness(updatedProfile)

  setUserProfiles(
    getProfileCenterState().userProfiles.map((item) => (item.id === userProfileId ? updatedProfile : item)),
  )

  appendAuditEvent(
    createAuditEvent('user-001', 'homeowner', 'shared_profile_updated', 'user_profile', userProfileId, null, {
      version: updatedProfile.version,
    }),
  )

  return {
    userProfile: updatedProfile,
    completenessPercent: selectOverallCompleteness(userProfileId),
  }
}

export async function upsertRoleExtension(
  userProfileId: string,
  roleCode: RoleExtensionProfile['roleCode'],
  payload: UpsertRoleExtensionPayload,
): Promise<{ roleExtension: RoleExtensionProfile; completionPercent: number; missingFields: string[] }> {
  const current = selectRoleExtensions(userProfileId).find((item) => item.roleCode === roleCode)

  if (!current) {
    throw new Error(profileCenterErrorCodes.roleExtensionValidationFailed)
  }

  requireMatchingVersion(current.version, payload.version)
  const updatedAt = nowIso()
  const candidate: RoleExtensionProfile = {
    ...current,
    extensionData: {
      ...current.extensionData,
      ...payload.extensionData,
    },
    updatedAt,
    version: nextRecordVersion(current.version),
  }

  const evaluation = evaluateRoleExtension(candidate)
  const updatedRoleExtension: RoleExtensionProfile = {
    ...candidate,
    ...evaluation,
  }

  setRoleExtensions(
    getProfileCenterState().roleExtensions.map((item) =>
      item.id === updatedRoleExtension.id ? updatedRoleExtension : item,
    ),
  )

  appendAuditEvent(
    createAuditEvent('user-001', roleCode, 'role_extension_updated', 'role_extension', updatedRoleExtension.id, null, {
      roleCode,
      version: updatedRoleExtension.version,
    }),
  )

  const missingFields = updatedRoleExtension.requiredFields.filter((field) => {
    const value = updatedRoleExtension.extensionData[field]
    return !(typeof value === 'string' ? value.trim().length > 0 : value !== null && value !== undefined && value !== '')
  })

  return {
    roleExtension: updatedRoleExtension,
    completionPercent: selectOverallCompleteness(userProfileId),
    missingFields,
  }
}

export async function processDeletionRequest(
  userProfileId: string,
  actorId: string,
): Promise<ProcessDeletionRequestResponse> {
  const current = selectPrimaryProfile(userProfileId)
  const deletedAt = nowIso()
  const updatedProfile: UserProfile = {
    ...current,
    profileStatus: 'soft_deleted',
    deletedAt,
    retentionUntil: computeRetentionUntil(deletedAt),
    updatedAt: deletedAt,
    version: nextRecordVersion(current.version),
  }

  setUserProfiles(
    getProfileCenterState().userProfiles.map((item) => (item.id === userProfileId ? updatedProfile : item)),
  )

  appendAuditEvent(
    createAuditEvent(actorId, 'homeowner', 'profile_soft_deleted', 'user_profile', userProfileId, 'user_requested_deletion', {
      retentionUntil: updatedProfile.retentionUntil,
    }),
  )

  return {
    userProfile: updatedProfile,
    retention: {
      retentionYears: 7,
      accessRestriction: 'compliance_and_audit_roles_only',
    },
  }
}