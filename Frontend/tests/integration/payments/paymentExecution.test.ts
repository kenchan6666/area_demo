import { beforeEach, describe, expect, test } from 'vitest'

import { executePayment, listPaymentAttempts } from '../../../src/features/payments/services/paymentMockService'
import { resetPaymentsStore } from '../../../src/features/payments/state/paymentsStore'

describe('payment execution integration', () => {
  beforeEach(() => {
    resetPaymentsStore()
  })

  test('executes card payment and persists attempt', async () => {
    const result = await executePayment('ms-001', {
      method: 'card',
      amount: 80000,
      idempotencyKey: 'integration-card-1',
    })

    expect(result.paymentAttempt.status).toBe('paid')

    const attempts = await listPaymentAttempts('proj-hk-001', { milestoneId: 'ms-001' })
    expect(attempts.attempts.length).toBeGreaterThan(0)
  })
})
