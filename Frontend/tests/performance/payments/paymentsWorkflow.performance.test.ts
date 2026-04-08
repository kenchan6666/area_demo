import { describe, expect, test } from 'vitest'

import { getPaymentWorkspace } from '../../../src/features/payments/services/paymentMockService'

describe('payments workflow performance budget', () => {
  test('loads workspace within local budget', async () => {
    const start = performance.now()
    await getPaymentWorkspace('proj-hk-001')
    const durationMs = performance.now() - start

    expect(durationMs).toBeLessThan(2500)
  })
})
