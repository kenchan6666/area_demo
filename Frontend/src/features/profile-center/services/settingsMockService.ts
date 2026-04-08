import { profileCenterErrorCodes } from './contracts'
import { computeRetentionUntil, ensureMandatoryNotificationCategories, ensureNotSoftDeleted } from './policyGuards'
import {
  appendAuditEvent,
  getProfileCenterState,
  selectNotificationPreferences,
  selectPrimaryProfile,
  selectSecurityPreferences,
  setNotificationPreferences,
  setSecurityPreferences,
} from '../state/profileCenterStore'
import type { UpdateNotificationPreferencesPayload, UpdateSecurityPreferencesPayload } from './contracts'
import type { NotificationPreferenceSet, SecurityPreferenceSet } from '../types/profileCenter.types'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

function nowIso(): string {
  return new Date().toISOString()
}

function appendSettingsAudit(actionType: string, targetType: string, targetId: string, metadata: Record<string, unknown>) {
  const createdAt = nowIso()
  appendAuditEvent({
    id: `audit-${crypto.randomUUID()}`,
    actorId: 'user-001',
    actorRole: 'homeowner',
    actionType,
    targetType,
    targetId,
    reason: null,
    metadata,
    createdAt,
    retentionUntil: computeRetentionUntil(createdAt),
  })
}

function resolveLocalUserProfileId(userProfileId: string) {
  try {
    selectPrimaryProfile(userProfileId)
    return userProfileId
  } catch {
    return 'user-profile-001'
  }
}

export async function getSecurityPreferences(userProfileId = 'user-profile-001'): Promise<SecurityPreferenceSet> {
  try {
    const response = await fetch(`${API_BASE}/api/profile-center/users/${encodeURIComponent(userProfileId)}/security-preferences`)
    const payload = (await response.json().catch(() => ({}))) as
      | SecurityPreferenceSet
      | { securityPreferences: SecurityPreferenceSet; detail?: string }
    if (response.ok) {
      return 'securityPreferences' in payload ? payload.securityPreferences : payload
    }
  } catch {
    // Fall back to local store when API is unavailable.
  }

  return selectSecurityPreferences(resolveLocalUserProfileId(userProfileId))
}

export async function updateSecurityPreferences(
  userProfileId: string,
  payload: UpdateSecurityPreferencesPayload,
): Promise<{ securityPreferences: SecurityPreferenceSet; auditEventId: string }> {
  ensureNotSoftDeleted(selectPrimaryProfile(userProfileId))
  const current = selectSecurityPreferences(userProfileId)
  const updatedAt = nowIso()
  const next: SecurityPreferenceSet = {
    ...current,
    ...payload,
    updatedAt,
  }

  setSecurityPreferences(
    getProfileCenterState().securityPreferences.map((item) => (item.userProfileId === userProfileId ? next : item)),
  )

  const auditEventId = `audit-${crypto.randomUUID()}`
  appendAuditEvent({
    id: auditEventId,
    actorId: 'user-001',
    actorRole: 'homeowner',
    actionType: 'security_preferences_updated',
    targetType: 'security_preferences',
    targetId: next.id,
    reason: null,
    metadata: { ...payload },
    createdAt: updatedAt,
    retentionUntil: computeRetentionUntil(updatedAt),
  })

  return {
    securityPreferences: next,
    auditEventId,
  }
}

export async function getNotificationPreferences(userProfileId = 'user-profile-001'): Promise<NotificationPreferenceSet> {
  try {
    const response = await fetch(`${API_BASE}/api/profile-center/users/${encodeURIComponent(userProfileId)}/notification-preferences`)
    const payload = (await response.json().catch(() => ({}))) as
      | NotificationPreferenceSet
      | { notificationPreferences: NotificationPreferenceSet; detail?: string }
    if (response.ok) {
      return 'notificationPreferences' in payload ? payload.notificationPreferences : payload
    }
  } catch {
    // Fall back to local store when API is unavailable.
  }

  return selectNotificationPreferences(resolveLocalUserProfileId(userProfileId))
}

export async function updateNotificationPreferences(
  userProfileId: string,
  payload: UpdateNotificationPreferencesPayload,
): Promise<{ notificationPreferences: NotificationPreferenceSet }> {
  ensureNotSoftDeleted(selectPrimaryProfile(userProfileId))
  const current = selectNotificationPreferences(userProfileId)
  const updatedAt = nowIso()
  const nextCandidate: NotificationPreferenceSet = {
    ...current,
    channels: payload.channels,
    categoryPreferences: payload.categoryPreferences,
    updatedAt,
  }

  const normalized = ensureMandatoryNotificationCategories(nextCandidate)

  const attemptedDisabledMandatory = payload.categoryPreferences.some(
    (item) => normalized.mandatoryCategories.includes(item.category) && !item.enabled,
  )
  if (attemptedDisabledMandatory) {
    appendSettingsAudit('mandatory_notification_category_enforced', 'notification_preferences', current.id, {
      attemptedCategories: payload.categoryPreferences.filter((item) => !item.enabled).map((item) => item.category),
    })
  }

  setNotificationPreferences(
    getProfileCenterState().notificationPreferences.map((item) => (item.userProfileId === userProfileId ? normalized : item)),
  )

  appendSettingsAudit('notification_preferences_updated', 'notification_preferences', normalized.id, {
    mandatoryEnforced: attemptedDisabledMandatory,
  })

  return {
    notificationPreferences: normalized,
  }
}

export function assertMandatoryCategoriesEnabled(preferences: NotificationPreferenceSet): void {
  const disabledMandatory = preferences.categoryPreferences.filter(
    (item) => preferences.mandatoryCategories.includes(item.category) && !item.enabled,
  )

  if (disabledMandatory.length > 0) {
    throw new Error(profileCenterErrorCodes.mandatoryNotificationCategoryEnforced)
  }
}