import { DISPUTE_ESCALATION_DAYS } from '../constants'
import { appendAuditEvent } from './auditTrail'
import { addDispute, getPaymentsState, setMilestones } from '../state/paymentsStore'
import type { DisputeCase } from '../types/payments.types'

interface OverrideRequest {
  id: string
  milestoneId: string
  reason: string
  confirmations: Array<{ adminId: string; confirmedAt: string }>
  status: 'pending_dual_confirmation' | 'approved'
}

const overrides = new Map<string, OverrideRequest>()
const disputesById = new Map<string, DisputeCase>()

function nowIso(): string {
  return new Date().toISOString()
}

function nextId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

export function requestReleaseOverride(milestoneId: string, requestorId: string, reason: string) {
  const entry: OverrideRequest = {
    id: nextId('override'),
    milestoneId,
    reason,
    confirmations: [],
    status: 'pending_dual_confirmation',
  }
  overrides.set(entry.id, entry)
  appendAuditEvent('proj-hk-001', 'override_requested', requestorId, { milestoneId, reason })
  return {
    overrideRequestId: entry.id,
    status: entry.status,
  }
}

export function confirmReleaseOverride(overrideRequestId: string, adminId: string) {
  const current = overrides.get(overrideRequestId)
  if (!current) {
    throw new Error('override_not_found')
  }

  if (!current.confirmations.find((item) => item.adminId === adminId)) {
    current.confirmations.push({ adminId, confirmedAt: nowIso() })
  }

  if (current.confirmations.length >= 2) {
    current.status = 'approved'
  }

  appendAuditEvent('proj-hk-001', 'override_confirmed', adminId, {
    overrideRequestId,
    confirmationCount: current.confirmations.length,
  })

  return {
    status: current.status,
    confirmations: current.confirmations,
  }
}

export function openDisputeCase(
  milestoneId: string,
  payload: Pick<DisputeCase, 'reasonCategory' | 'summary'>,
): DisputeCase {
  const createdAt = nowIso()
  const escalationDue = new Date(Date.now() + DISPUTE_ESCALATION_DAYS * 24 * 60 * 60 * 1000).toISOString()
  const dispute: DisputeCase = {
    id: nextId('dispute'),
    milestoneId,
    openedByUserId: 'owner-001',
    reasonCategory: payload.reasonCategory,
    summary: payload.summary,
    status: 'open',
    escalationDueAt: escalationDue,
    escalatedAt: null,
    resolutionType: null,
    resolutionNote: null,
    createdAt,
    resolvedAt: null,
    retentionUntil: new Date(Date.now() + 7 * 365.25 * 24 * 60 * 60 * 1000).toISOString(),
  }

  addDispute(dispute)
  disputesById.set(dispute.id, dispute)
  setMilestones(
    getPaymentsState().milestones.map((item) =>
      item.id === milestoneId
        ? {
            ...item,
            disputeOpen: true,
            releaseStatus: 'disputed',
          }
        : item,
    ),
  )
  appendAuditEvent('proj-hk-001', 'dispute_opened', 'owner-001', { milestoneId })
  return dispute
}

export function respondDispute(disputeCaseId: string, actorId: string, responseNote: string) {
  const dispute = disputesById.get(disputeCaseId)
  if (!dispute) {
    throw new Error('dispute_not_found')
  }

  dispute.status = 'in_review'
  appendAuditEvent('proj-hk-001', 'dispute_responded', actorId, {
    disputeCaseId,
    responseNote,
  })

  return dispute
}

export function resolveDispute(disputeCaseId: string, actorId: string, resolutionType: DisputeCase['resolutionType']) {
  const dispute = disputesById.get(disputeCaseId)
  if (!dispute) {
    throw new Error('dispute_not_found')
  }

  dispute.status = 'resolved'
  dispute.resolutionType = resolutionType
  dispute.resolvedAt = nowIso()
  appendAuditEvent('proj-hk-001', 'dispute_resolved', actorId, {
    disputeCaseId,
    resolutionType,
  })

  return dispute
}

export function escalateOverdueDisputes(referenceTimeIso: string): DisputeCase[] {
  const reference = new Date(referenceTimeIso).getTime()
  const escalated: DisputeCase[] = []

  disputesById.forEach((dispute) => {
    if (
      (dispute.status === 'open' || dispute.status === 'in_review') &&
      new Date(dispute.escalationDueAt).getTime() <= reference
    ) {
      dispute.status = 'escalated'
      dispute.escalatedAt = referenceTimeIso
      escalated.push(dispute)
      appendAuditEvent('proj-hk-001', 'dispute_escalated', 'system', {
        disputeCaseId: dispute.id,
      })
    }
  })

  return escalated
}
