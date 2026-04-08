import { beforeEach, describe, expect, test } from 'vitest'

import { approveMilestoneRelease, executePayment } from '../../../src/features/payments/services/paymentMockService'
import { resetPaymentsStore } from '../../../src/features/payments/state/paymentsStore'

describe('SC-005 first attempt completion protocol', () => {
  beforeEach(() => {
    resetPaymentsStore()
  })

  test('simulated first-attempt completion rate meets 90%', async () => {
    await approveMilestoneRelease('ms-001', 'owner-001')

    const outcomes = await Promise.all(
      Array.from({ length: 10 }).map((_, index) =>
        executePayment('ms-001', {
          method: 'card',
          amount: 100,
          idempotencyKey: `sc5-${index}`,
        }),
      ),
    )

    const successful = outcomes.filter((item) => item.paymentAttempt.status === 'paid').length
    const rate = successful / outcomes.length

    expect(rate).toBeGreaterThanOrEqual(0.9)
  })
})
