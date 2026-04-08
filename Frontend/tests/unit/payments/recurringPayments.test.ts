import { describe, expect, test } from 'vitest'

import { executeRecurringSequence } from '../../../src/features/payments/services/gatewayMockService'

describe('recurring/installment sequence', () => {
  test('returns completed sequence with installment attempts', () => {
    const result = executeRecurringSequence('ms-001', {
      method: 'card',
      totalAmount: 300,
      installmentCount: 3,
      scheduleMode: 'immediate',
      idempotencyKey: 'recurring-1',
    })

    expect(result.sequenceStatus).toBe('completed')
    expect(result.attempts).toHaveLength(3)
    expect(result.attempts[0].installmentCount).toBe(3)
  })
})
