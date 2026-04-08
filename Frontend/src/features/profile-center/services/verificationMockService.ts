import { profileCenterContractConfig } from './contracts'
import { computeRetentionUntil, ensureReviewNoteRequired, shouldEscalateVerificationCase } from './policyGuards'
import { syncTrustBadgeForUser } from './trustMockService'
import {
  appendAuditEvent,
  getProfileCenterState,
  selectVerificationCases,
  setVerificationCases,
} from '../state/profileCenterStore'
import type { ReviewVerificationCasePayload, SubmitVerificationCasePayload } from './contracts'
import type { VerificationCase } from '../types/profileCenter.types'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

function nowIso(): string {
  return new Date().toISOString()
}

export async function listVerificationCases(userProfileId = 'user-profile-001') {
  try {
    const response = await fetch(`${API_BASE}/api/profile-center/users/${encodeURIComponent(userProfileId)}/verification-cases`)
    const payload = (await response.json().catch(() => ({}))) as {
      cases?: VerificationCase[]
      counts?: {
        pending_review: number
        escalated: number
        resubmission_required: number
      }
      detail?: string
    }
    if (response.ok && payload.cases && payload.counts) {
      return {
        cases: payload.cases,
        counts: payload.counts,
      }
    }
  } catch {
    // Fall back to local store when API is unavailable.
  }

  const cases = selectVerificationCases(userProfileId)
  return {
    cases,
    counts: {
      pending_review: cases.filter((item) => item.status === 'pending_review').length,
      escalated: cases.filter((item) => item.status === 'escalated').length,
      resubmission_required: cases.filter((item) => item.status === 'resubmission_required').length,
    },
  }
}

export async function submitVerificationCase(userProfileId: string, payload: SubmitVerificationCasePayload) {
  const submittedAt = nowIso()
  const verificationCase: VerificationCase = {
    id: `verification-${crypto.randomUUID()}`,
    userProfileId,
    caseType: payload.caseType,
    submittedItems: payload.submittedItems,
    status: 'pending_review',
    reviewerId: null,
    reviewNote: null,
    submittedAt,
    reviewedAt: null,
    escalationDueAt: new Date(Date.now() + profileCenterContractConfig.escalationHours * 60 * 60 * 1000).toISOString(),
    escalatedAt: null,
    updatedAt: submittedAt,
  }

  setVerificationCases([...getProfileCenterState().verificationCases, verificationCase])
  appendAuditEvent({
    id: `audit-${crypto.randomUUID()}`,
    actorId: 'user-001',
    actorRole: 'homeowner',
    actionType: 'verification_case_submitted',
    targetType: 'verification_case',
    targetId: verificationCase.id,
    reason: null,
    metadata: {
      caseType: payload.caseType,
    },
    createdAt: submittedAt,
    retentionUntil: computeRetentionUntil(submittedAt),
  })

  syncTrustBadgeForUser(userProfileId)

  return {
    verificationCase,
    escalationDueAt: verificationCase.escalationDueAt,
  }
}

export async function reviewVerificationCase(
  caseId: string,
  adminId: string,
  payload: ReviewVerificationCasePayload,
) {
  ensureReviewNoteRequired(payload.decision, payload.reviewNote)
  const reviewedAt = nowIso()
  let updatedCase: VerificationCase | null = null

  setVerificationCases(
    getProfileCenterState().verificationCases.map((item) => {
      if (item.id !== caseId) {
        return item
      }

      updatedCase = {
        ...item,
        status: payload.decision,
        reviewerId: adminId,
        reviewNote: payload.reviewNote,
        reviewedAt,
        updatedAt: reviewedAt,
      }

      return updatedCase
    }),
  )

  if (!updatedCase) {
    throw new Error('verification_case_not_found')
  }

  const resolvedCase = updatedCase as VerificationCase

  appendAuditEvent({
    id: `audit-${crypto.randomUUID()}`,
    actorId: adminId,
    actorRole: 'verification_admin',
    actionType: 'verification_case_reviewed',
    targetType: 'verification_case',
    targetId: caseId,
    reason: payload.reviewNote,
    metadata: {
      decision: payload.decision,
    },
    createdAt: reviewedAt,
    retentionUntil: computeRetentionUntil(reviewedAt),
  })

  syncTrustBadgeForUser(resolvedCase.userProfileId)
  return { verificationCase: resolvedCase }
}

export async function runVerificationEscalationSweep(now = nowIso()) {
  const escalatedCaseIds: string[] = []

  setVerificationCases(
    getProfileCenterState().verificationCases.map((item) => {
      if (!shouldEscalateVerificationCase(item, now)) {
        return item
      }

      escalatedCaseIds.push(item.id)
      return {
        ...item,
        status: 'escalated',
        escalatedAt: now,
        updatedAt: now,
      }
    }),
  )

  if (escalatedCaseIds.length > 0) {
    appendAuditEvent({
      id: `audit-${crypto.randomUUID()}`,
      actorId: 'system',
      actorRole: 'system',
      actionType: 'verification_cases_escalated',
      targetType: 'verification_queue',
      targetId: 'global',
      reason: null,
      metadata: {
        escalatedCaseIds,
      },
      createdAt: now,
      retentionUntil: computeRetentionUntil(now),
    })
    const affectedUsers = new Set(
      getProfileCenterState().verificationCases
        .filter((item) => escalatedCaseIds.includes(item.id))
        .map((item) => item.userProfileId),
    )
    affectedUsers.forEach((userProfileId) => {
      syncTrustBadgeForUser(userProfileId)
    })
  }

  return {
    escalatedCaseIds,
    totalEscalated: escalatedCaseIds.length,
  }
}