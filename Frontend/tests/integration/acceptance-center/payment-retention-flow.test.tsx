import { beforeEach, describe, expect, it } from 'vitest'

import { retentionMockService } from '../../../src/features/acceptance-center/services/retentionMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('payment retention flow', () => {
  beforeEach(() => {
    resetDb()
  })

  it('blocks payment release when acceptance is not approved', async () => {
    const result = await retentionMockService.evaluatePaymentRelease('accept-case-hk-001')
    expect(result.canReleaseFinalPayment).toBe(false)
    expect(result.reasons).toContain('acceptance_required_for_payment')
  })
})
