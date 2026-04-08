import { PAYMENT_REPLAY_WINDOW_MS } from '../constants'
import { paymentErrorCodes } from './errorCodes'
import type { ExecutePaymentPayload, ExecutePaymentResponse, ExecuteRecurringResponse } from './contracts'
import type { PaymentAttempt, PaymentGatewayTransaction } from '../types/payments.types'

interface ReplayRecord {
  at: number
  response: ExecutePaymentResponse
}

const replayCache = new Map<string, ReplayRecord>()

function randomId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

function createAttempt(
  milestoneId: string,
  payload: ExecutePaymentPayload,
  status: PaymentAttempt['status'],
): PaymentAttempt {
  const now = new Date().toISOString()
  return {
    id: randomId('att'),
    milestoneId,
    method: payload.method,
    requestedAmount: payload.amount,
    status,
    idempotencyKey: payload.idempotencyKey,
    recurringGroupId: null,
    installmentIndex: null,
    installmentCount: null,
    initiatedByUserId: 'owner-001',
    initiatedByRole: 'homeowner',
    initiatedAt: now,
    completedAt: now,
    failureCode: null,
    failureMessage: null,
  }
}

function createGatewayTransaction(attemptId: string): PaymentGatewayTransaction {
  return {
    id: randomId('tx'),
    paymentAttemptId: attemptId,
    provider: 'mock_gateway',
    externalTransactionId: randomId('external'),
    providerStatus: 'settled',
    providerResponseCode: '00',
    providerResponseMessage: 'approved',
    processedAt: new Date().toISOString(),
  }
}

export function executePaymentAttempt(
  milestoneId: string,
  payload: ExecutePaymentPayload,
): ExecutePaymentResponse {
  if (payload.method === 'bank_transfer' && (!payload.bankTransferProof || payload.bankTransferProof.length === 0)) {
    throw new Error(paymentErrorCodes.bankTransferProofRequired)
  }

  const replayKey = `${milestoneId}:${payload.idempotencyKey}:${payload.amount}`
  const existing = replayCache.get(replayKey)
  const now = Date.now()

  if (existing && now - existing.at <= PAYMENT_REPLAY_WINDOW_MS) {
    return existing.response
  }

  const status: PaymentAttempt['status'] = payload.method === 'bank_transfer' ? 'pending' : 'paid'
  const attempt = createAttempt(milestoneId, payload, status)
  const nextActions = payload.method === 'bank_transfer' ? ['manual_follow_up'] : []
  const response: ExecutePaymentResponse = {
    paymentAttempt: attempt,
    gatewayTransaction: payload.method === 'bank_transfer' ? null : createGatewayTransaction(attempt.id),
    nextActions,
  }

  replayCache.set(replayKey, { at: now, response })
  return response
}

export function executeRecurringSequence(
  milestoneId: string,
  payload: {
    method: ExecutePaymentPayload['method']
    totalAmount: number
    installmentCount: number
    scheduleMode: 'immediate' | 'staged'
    idempotencyKey: string
  },
): ExecuteRecurringResponse {
  if (payload.installmentCount <= 0) {
    throw new Error(paymentErrorCodes.recurringInstallmentInvalid)
  }

  const installmentAmount = Number((payload.totalAmount / payload.installmentCount).toFixed(2))
  const recurringGroupId = randomId('group')

  const attempts: PaymentAttempt[] = Array.from({ length: payload.installmentCount }, (_, index) => {
    const now = new Date().toISOString()
    return {
      id: randomId('att'),
      milestoneId,
      method: payload.method,
      requestedAmount: installmentAmount,
      status: 'paid',
      idempotencyKey: `${payload.idempotencyKey}:${index + 1}`,
      recurringGroupId,
      installmentIndex: index + 1,
      installmentCount: payload.installmentCount,
      initiatedByUserId: 'owner-001',
      initiatedByRole: 'homeowner',
      initiatedAt: now,
      completedAt: now,
      failureCode: null,
      failureMessage: null,
    }
  })

  return {
    attempts,
    recurringGroupId,
    sequenceStatus: 'completed',
  }
}

export function clearGatewayReplayCache(): void {
  replayCache.clear()
}
