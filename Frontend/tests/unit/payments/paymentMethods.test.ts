import { describe, expect, test } from 'vitest'

import { executePaymentAttempt } from '../../../src/features/payments/services/gatewayMockService'

describe('payment method validations', () => {
  test('requires proof for bank transfer', () => {
    expect(() =>
      executePaymentAttempt('ms-001', {
        method: 'bank_transfer',
        amount: 100,
        idempotencyKey: 'proof-required',
      }),
    ).toThrow('bank_transfer_proof_required')
  })

  test('bank transfer remains pending with follow-up action', () => {
    const result = executePaymentAttempt('ms-001', {
      method: 'bank_transfer',
      amount: 100,
      idempotencyKey: 'proof-ok',
      bankTransferProof: [{ fileName: 'proof.jpg', fileRef: 'file://proof.jpg' }],
    })

    expect(result.paymentAttempt.status).toBe('pending')
    expect(result.nextActions).toContain('manual_follow_up')
  })
})
