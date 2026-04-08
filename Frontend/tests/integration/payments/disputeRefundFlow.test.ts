import { beforeEach, describe, expect, test } from 'vitest'

import { openDisputeCase, resolveDispute } from '../../../src/features/payments/services/disputeMockService'
import { createRefundRequest, decideRefundRequest, processRefund } from '../../../src/features/payments/services/refundMockService'
import { executePayment } from '../../../src/features/payments/services/paymentMockService'
import { resetPaymentsStore } from '../../../src/features/payments/state/paymentsStore'

describe('dispute to refund flow', () => {
  beforeEach(() => {
    resetPaymentsStore()
  })

  test('supports dispute open, resolve, and refund processing', async () => {
    await executePayment('ms-001', {
      method: 'card',
      amount: 800,
      idempotencyKey: 'dispute-flow-paid',
    })

    const dispute = openDisputeCase('ms-001', {
      reasonCategory: 'overcharge',
      summary: 'amount mismatch',
    })
    expect(dispute.status).toBe('open')

    resolveDispute(dispute.id, 'admin-001', 'refund_partial')

    const refund = createRefundRequest('ms-001', {
      refundType: 'partial',
      requestedAmount: 200,
      reason: 'settlement',
    })

    const decided = decideRefundRequest(refund.id, 'approved', 'approved for partial amount')
    expect(decided.status).toBe('approved')

    const processed = processRefund(refund.id, 'admin-001')
    expect(processed.status).toBe('processed')
  })
})
