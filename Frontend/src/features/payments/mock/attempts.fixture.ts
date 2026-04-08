import type { PaymentAttempt } from '../types/payments.types'

export const attemptsFixture: PaymentAttempt[] = [
  {
    id: 'att-001',
    milestoneId: 'ms-001',
    method: 'card',
    requestedAmount: 80000,
    status: 'paid',
    idempotencyKey: 'idem-001',
    recurringGroupId: null,
    installmentIndex: null,
    installmentCount: null,
    initiatedByUserId: 'owner-001',
    initiatedByRole: 'homeowner',
    initiatedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    failureCode: null,
    failureMessage: null,
  },
]
