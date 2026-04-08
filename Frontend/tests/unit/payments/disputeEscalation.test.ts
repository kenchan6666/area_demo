import { beforeEach, describe, expect, test } from 'vitest'

import { escalateOverdueDisputes, openDisputeCase } from '../../../src/features/payments/services/disputeMockService'
import { resetPaymentsStore } from '../../../src/features/payments/state/paymentsStore'

describe('dispute escalation timer', () => {
  beforeEach(() => {
    resetPaymentsStore()
  })

  test('escalates open disputes after due date', () => {
    const dispute = openDisputeCase('ms-001', {
      reasonCategory: 'incomplete_work',
      summary: 'handover incomplete',
    })

    const escalated = escalateOverdueDisputes(new Date(Date.now() + 16 * 24 * 60 * 60 * 1000).toISOString())
    expect(escalated.map((item) => item.id)).toContain(dispute.id)
    expect(escalated[0].status).toBe('escalated')
  })
})
