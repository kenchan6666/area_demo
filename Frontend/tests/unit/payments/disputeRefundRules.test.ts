import { beforeEach, describe, expect, test } from 'vitest'

import { executePayment, requestMilestoneRelease } from '../../../src/features/payments/services/paymentMockService'
import { openDisputeCase } from '../../../src/features/payments/services/disputeMockService'
import { createRefundRequest } from '../../../src/features/payments/services/refundMockService'
import { resetPaymentsStore } from '../../../src/features/payments/state/paymentsStore'

describe('dispute and refund guardrails', () => {
  beforeEach(() => {
    resetPaymentsStore()
  })

  test('release is blocked when dispute is open', async () => {
    await openDisputeCase('ms-001', { reasonCategory: 'defective_work', summary: 'finish mismatch' })
    const release = await requestMilestoneRelease('ms-001', 'contractor-001')
    expect(release.releaseCheck.reasons).toContain('dispute_hold_active')
  })

  test('refund request cannot exceed paid amount', async () => {
    await executePayment('ms-001', {
      method: 'card',
      amount: 500,
      idempotencyKey: 'paid-before-refund',
    })

    expect(() =>
      createRefundRequest('ms-001', {
        refundType: 'partial',
        requestedAmount: 999999,
        reason: 'overcharge',
      }),
    ).toThrow('refund_amount_exceeds_paid')
  })
})
