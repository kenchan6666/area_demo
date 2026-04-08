import { describe, expect, test } from 'vitest'

import { paymentContractConfig } from '../../../src/features/payments/services/contracts'
import { paymentErrorCodes } from '../../../src/features/payments/services/errorCodes'

describe('payments contract map', () => {
  test('exposes supported payment methods', () => {
    expect(paymentContractConfig.supportedMethods).toContain('card')
    expect(paymentContractConfig.supportedMethods).toContain('fps_qr')
    expect(paymentContractConfig.supportedMethods).toContain('ewallet')
    expect(paymentContractConfig.supportedMethods).toContain('bank_transfer')
  })

  test('includes required error codes', () => {
    expect(paymentErrorCodes.homeownerApprovalRequired).toBe('homeowner_approval_required')
    expect(paymentErrorCodes.idempotentReplay).toBe('idempotent_replay')
  })
})
