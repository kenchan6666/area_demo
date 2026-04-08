import {
  type ApplyAccountStatusActionPayload,
  profileCenterErrorCodes,
  type SearchUsersByAdminPayload,
  type SearchUsersByAdminResponse,
  type UpsertAdminCasePayload,
} from './contracts'
import { computeRetentionUntil, ensureAdminPermission, ensureDistinctTrustOverrideApprover, ensureTrustOverrideRequestor } from './policyGuards'
import {
  appendAuditEvent,
  getProfileCenterState,
  selectAdminCases,
  selectAuditEvents,
  setAdminCases,
  setTrustBadgeStates,
  setUserProfiles,
} from '../state/profileCenterStore'
import type { AdminCaseRecord, AuditEvent, ProfileRoleCode, TrustBadgeLevel, TrustBadgeState, UserProfile } from '../types/profileCenter.types'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

type TrustOverrideRequest = {
  id: string
  userProfileId: string
  requestedByAdminId: string
  requestedByRole: ProfileRoleCode
  targetBadgeLevel: TrustBadgeLevel
  reason: string
  confirmations: Array<{ adminId: string; confirmedAt: string }>
}

const trustOverrideRequests = new Map<string, TrustOverrideRequest>()

function nowIso(): string {
  return new Date().toISOString()
}

function appendAdminAudit(actorId: string, actorRole: AuditEvent['actorRole'], actionType: string, targetType: string, targetId: string, metadata: Record<string, unknown>, reason: string | null = null) {
  const createdAt = nowIso()
  appendAuditEvent({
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
  })
}

export function resetAdminOverrideState(): void {
  trustOverrideRequests.clear()
}

export async function searchUsersByAdmin(payload: SearchUsersByAdminPayload): Promise<SearchUsersByAdminResponse> {
  try {
    const response = await fetch(`${API_BASE}/api/profile-center/admin/users/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const result = (await response.json().catch(() => ({}))) as SearchUsersByAdminResponse & { detail?: string }
    if (response.ok && Array.isArray(result.users) && typeof result.total === 'number') {
      return result
    }
  } catch {
    // Fall back to local store when API is unavailable.
  }

  let users = [...getProfileCenterState().userProfiles]

  if (payload.query) {
    const query = payload.query.toLowerCase()
    users = users.filter(
      (item) =>
        item.displayName.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.accountId.toLowerCase().includes(query),
    )
  }

  if (payload.accountStatus && payload.accountStatus.length > 0) {
    users = users.filter((item) => payload.accountStatus?.includes(item.profileStatus))
  }

  if (payload.roles && payload.roles.length > 0) {
    const roleExtensions = getProfileCenterState().roleExtensions
    users = users.filter((item) =>
      roleExtensions.some((extension) => extension.userProfileId === item.id && payload.roles?.includes(extension.roleCode)),
    )
  }

  const start = (payload.page - 1) * payload.pageSize
  const end = start + payload.pageSize

  return {
    users: users.slice(start, end),
    total: users.length,
  }
}

export async function upsertAdminCase(caseIdOrNull: string | null, adminId: string, payload: UpsertAdminCasePayload) {
  const now = nowIso()
  let nextCase: AdminCaseRecord

  if (caseIdOrNull) {
    const existing = selectAdminCases().find((item) => item.id === caseIdOrNull)
    if (!existing) {
      throw new Error('admin_case_not_found')
    }

    nextCase = {
      ...existing,
      status: payload.status,
      updatedAt: now,
      notes: payload.note
        ? [
            ...existing.notes,
            { noteId: `case-note-${crypto.randomUUID()}`, authorId: adminId, content: payload.note, createdAt: now },
          ]
        : existing.notes,
    }
    setAdminCases(getProfileCenterState().adminCases.map((item) => (item.id === caseIdOrNull ? nextCase : item)))
  } else {
    nextCase = {
      id: `admin-case-${crypto.randomUUID()}`,
      userProfileId: payload.userProfileId,
      caseType: payload.caseType,
      status: payload.status,
      assignedAdminId: adminId,
      notes: payload.note
        ? [{ noteId: `case-note-${crypto.randomUUID()}`, authorId: adminId, content: payload.note, createdAt: now }]
        : [],
      escalationLevel: 'none',
      createdAt: now,
      updatedAt: now,
    }
    setAdminCases([...getProfileCenterState().adminCases, nextCase])
  }

  appendAdminAudit(adminId, 'verification_admin', 'admin_case_upserted', 'admin_case', nextCase.id, {
    caseType: nextCase.caseType,
    status: nextCase.status,
  })

  return { adminCase: nextCase }
}

export async function requestTrustBadgeOverride(
  userProfileId: string,
  adminId: string,
  adminRole: ProfileRoleCode,
  payload: { targetBadgeLevel: TrustBadgeLevel; reason: string },
) {
  ensureTrustOverrideRequestor(adminRole)
  const now = nowIso()
  const requestId = `override-${crypto.randomUUID()}`
  trustOverrideRequests.set(requestId, {
    id: requestId,
    userProfileId,
    requestedByAdminId: adminId,
    requestedByRole: adminRole,
    targetBadgeLevel: payload.targetBadgeLevel,
    reason: payload.reason,
    confirmations: [{ adminId, confirmedAt: now }],
  })

  appendAdminAudit(adminId, adminRole, 'trust_override_requested', 'trust_badge', userProfileId, {
    targetBadgeLevel: payload.targetBadgeLevel,
    overrideRequestId: requestId,
  }, payload.reason)

  return {
    overrideRequestId: requestId,
    status: 'pending_dual_confirmation' as const,
  }
}

export async function confirmTrustBadgeOverride(overrideRequestId: string, adminId: string, adminRole: ProfileRoleCode) {
  ensureAdminPermission(adminRole)
  const request = trustOverrideRequests.get(overrideRequestId)
  if (!request) {
    throw new Error(profileCenterErrorCodes.trustOverrideDualConfirmationRequired)
  }

  ensureDistinctTrustOverrideApprover(request.requestedByAdminId, adminId)
  const confirmedAt = nowIso()
  request.confirmations.push({ adminId, confirmedAt })

  const trustBadge = getProfileCenterState().trustBadgeStates.find((item) => item.userProfileId === request.userProfileId)
  if (!trustBadge) {
    throw new Error('trust_badge_not_found')
  }

  const updatedTrustBadge = {
    ...trustBadge,
    badgeLevel: request.targetBadgeLevel,
    visibilityStatus: (request.targetBadgeLevel === 'none' ? 'hidden' : 'visible') as TrustBadgeState['visibilityStatus'],
    overrideStatus: 'applied' as const,
    overrideRequestId,
    updatedAt: confirmedAt,
  }

  setTrustBadgeStates(
    getProfileCenterState().trustBadgeStates.map((item) =>
      item.userProfileId === request.userProfileId ? updatedTrustBadge : item,
    ),
  )

  appendAdminAudit(adminId, adminRole, 'trust_override_confirmed', 'trust_badge', updatedTrustBadge.id, {
    overrideRequestId,
    confirmations: request.confirmations,
  }, request.reason)

  return {
    trustBadge: updatedTrustBadge,
    status: 'applied' as const,
    confirmations: request.confirmations,
  }
}

export async function applyAccountStatusAction(
  userProfileId: string,
  adminId: string,
  adminRole: ProfileRoleCode,
  payload: ApplyAccountStatusActionPayload,
) {
  ensureAdminPermission(adminRole)
  const current = getProfileCenterState().userProfiles.find((item) => item.id === userProfileId)
  if (!current) {
    throw new Error('user_profile_not_found')
  }

  const updated: UserProfile = {
    ...current,
    profileStatus: payload.targetStatus,
    updatedAt: nowIso(),
    version: current.version + 1,
  }

  setUserProfiles(getProfileCenterState().userProfiles.map((item) => (item.id === userProfileId ? updated : item)))
  appendAdminAudit(adminId, adminRole, 'account_status_changed', 'user_profile', userProfileId, {
    targetStatus: payload.targetStatus,
  }, payload.reason)

  return {
    userProfile: updated,
    auditEventId: selectAuditEvents().at(-1)?.id ?? null,
  }
}

export async function applyBulkAccountStatusAction(
  userProfileIds: string[],
  adminId: string,
  adminRole: ProfileRoleCode,
  payload: ApplyAccountStatusActionPayload,
) {
  const results = await Promise.all(
    userProfileIds.map(async (userProfileId) => {
      try {
        const result = await applyAccountStatusAction(userProfileId, adminId, adminRole, payload)
        return { userProfileId, ok: true, status: result.userProfile.profileStatus }
      } catch (error) {
        return { userProfileId, ok: false, error: error instanceof Error ? error.message : 'unknown_error' }
      }
    }),
  )

  appendAdminAudit(adminId, adminRole, 'bulk_account_status_applied', 'user_directory', 'bulk', {
    targetStatus: payload.targetStatus,
    total: userProfileIds.length,
    successCount: results.filter((item) => item.ok).length,
  }, payload.reason)

  return results
}

export function listAdminAuditEvents() {
  return {
    events: selectAuditEvents(),
    total: selectAuditEvents().length,
  }
}