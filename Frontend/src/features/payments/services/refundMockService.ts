import { addRefund, getPaymentsState } from '../state/paymentsStore'
import { appendAuditEvent } from './auditTrail'
import { paymentErrorCodes } from './errorCodes'
import type { RefundRequest } from '../types/payments.types'

const refundsById = new Map<string, RefundRequest>()

function nextId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

export function createRefundRequest(
  milestoneId: string,
  payload: Pick<RefundRequest, 'refundType' | 'requestedAmount' | 'reason'>,
): RefundRequest {
  const state = getPaymentsState()
  const paid = state.attempts
    .filter((attempt) => attempt.milestoneId === milestoneId && attempt.status === 'paid')
    .reduce((sum, attempt) => sum + attempt.requestedAmount, 0)

  if (payload.requestedAmount > paid) {
    throw new Error(paymentErrorCodes.refundAmountExceedsPaid)
  }

  const now = new Date().toISOString()
  const request: RefundRequest = {
    id: nextId('refund'),
    milestoneId,
    paymentAttemptId: state.attempts.find((attempt) => attempt.milestoneId === milestoneId)?.id ?? 'unknown',
    requestedByUserId: 'owner-001',
    refundType: payload.refundType,
    requestedAmount: payload.requestedAmount,
    reason: payload.reason,
    status: 'open',
    decisionByUserId: null,
    decisionNote: null,
    createdAt: now,
    resolvedAt: null,
    retentionUntil: new Date(Date.now() + 7 * 365.25 * 24 * 60 * 60 * 1000).toISOString(),
  }

  addRefund(request)
  refundsById.set(request.id, request)
  appendAuditEvent('proj-hk-001', 'refund_requested', 'owner-001', {
    milestoneId,
    amount: payload.requestedAmount,
  })

  return request
}

export function decideRefundRequest(refundRequestId: string, decision: 'approved' | 'rejected', decisionNote: string) {
  const request = refundsById.get(refundRequestId)
  if (!request) {
    throw new Error('refund_request_not_found')
  }

  request.status = decision === 'approved' ? 'approved' : 'rejected'
  request.decisionByUserId = 'admin-001'
  request.decisionNote = decisionNote

  appendAuditEvent('proj-hk-001', 'refund_decided', 'admin-001', {
    refundRequestId,
    decision,
  })

  return request
}

export function processRefund(refundRequestId: string, actorId: string) {
  const request = refundsById.get(refundRequestId)
  if (!request) {
    throw new Error('refund_request_not_found')
  }

  if (request.status !== 'approved') {
    throw new Error('refund_not_approved')
  }

  request.status = 'processed'
  request.resolvedAt = new Date().toISOString()

  appendAuditEvent('proj-hk-001', 'refund_processed', actorId, {
    refundRequestId,
    amount: request.requestedAmount,
  })

  return request
}
