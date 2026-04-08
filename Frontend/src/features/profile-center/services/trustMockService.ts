import { appendAuditEvent, getProfileCenterState, selectOverallCompleteness, setTrustBadgeStates } from '../state/profileCenterStore'
import { computeRetentionUntil } from './policyGuards'
import type { TrustBadgeState, VerificationCase } from '../types/profileCenter.types'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

function nowIso(): string {
  return new Date().toISOString()
}

export function deriveTrustBadgeState(
  currentState: TrustBadgeState,
  verificationCases: VerificationCase[],
  completenessPercent: number,
): TrustBadgeState {
  const hasApprovedVerification = verificationCases.some((item) => item.status === 'approved')
  const hasEscalatedVerification = verificationCases.some((item) => item.status === 'escalated')

  if (hasEscalatedVerification) {
    return {
      ...currentState,
      badgeLevel: 'basic',
      visibilityStatus: 'hidden',
      eligibilityStatus: 'review_required',
      eligibilityReasons: ['verification-escalated'],
      updatedAt: nowIso(),
    }
  }

  if (hasApprovedVerification && completenessPercent >= 80) {
    return {
      ...currentState,
      badgeLevel: 'verified',
      visibilityStatus: 'visible',
      eligibilityStatus: 'eligible',
      eligibilityReasons: ['verification-approved', 'profile-complete'],
      updatedAt: nowIso(),
    }
  }

  if (completenessPercent >= 70) {
    return {
      ...currentState,
      badgeLevel: 'basic',
      visibilityStatus: 'visible',
      eligibilityStatus: 'eligible',
      eligibilityReasons: ['profile-above-70'],
      updatedAt: nowIso(),
    }
  }

  return {
    ...currentState,
    badgeLevel: 'none',
    visibilityStatus: 'hidden',
    eligibilityStatus: 'ineligible',
    eligibilityReasons: ['profile-incomplete'],
    updatedAt: nowIso(),
  }
}

export async function getTrustBadgeState(userProfileId = 'user-profile-001'): Promise<TrustBadgeState> {
  try {
    const response = await fetch(`${API_BASE}/api/profile-center/users/${encodeURIComponent(userProfileId)}/trust-badge`)
    const payload = (await response.json().catch(() => ({}))) as TrustBadgeState | { trustBadge: TrustBadgeState; detail?: string }
    if (response.ok) {
      return 'trustBadge' in payload ? payload.trustBadge : payload
    }
  } catch {
    // Fall back to local store when API is unavailable.
  }

  const trustBadge = getProfileCenterState().trustBadgeStates.find((item) => item.userProfileId === userProfileId)
  if (!trustBadge) {
    throw new Error('trust_badge_not_found')
  }

  return trustBadge
}

export function syncTrustBadgeForUser(userProfileId = 'user-profile-001'): TrustBadgeState {
  const trustBadge = getProfileCenterState().trustBadgeStates.find((item) => item.userProfileId === userProfileId)
  if (!trustBadge) {
    throw new Error('trust_badge_not_found')
  }

  const next = deriveTrustBadgeState(
    trustBadge,
    getProfileCenterState().verificationCases.filter((item) => item.userProfileId === userProfileId),
    selectOverallCompleteness(userProfileId),
  )

  setTrustBadgeStates(
    getProfileCenterState().trustBadgeStates.map((item) => (item.userProfileId === userProfileId ? next : item)),
  )

  appendAuditEvent({
    id: `audit-${crypto.randomUUID()}`,
    actorId: 'system',
    actorRole: 'system',
    actionType: 'trust_badge_synced',
    targetType: 'trust_badge',
    targetId: next.id,
    reason: null,
    metadata: {
      badgeLevel: next.badgeLevel,
      visibilityStatus: next.visibilityStatus,
    },
    createdAt: nowIso(),
    retentionUntil: computeRetentionUntil(nowIso()),
  })

  return next
}