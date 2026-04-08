import { describe, expect, test } from 'vitest'

import { upsertPaymentPlan } from '../../../src/features/payments/services/paymentMockService'

describe('payment policy boundaries', () => {
  test('rejects upfront cap over policy limit', async () => {
    await expect(
      upsertPaymentPlan('proj-hk-001', {
        scheduleTemplate: '40-30-20-10',
        totalContractValue: 100000,
        upfrontCapPercent: 41,
        retentionPercent: 10,
      }),
    ).rejects.toThrow('upfront_cap_exceeded')
  })

  test('rejects retention below allowed range', async () => {
    await expect(
      upsertPaymentPlan('proj-hk-001', {
        scheduleTemplate: '40-30-20-10',
        totalContractValue: 100000,
        upfrontCapPercent: 40,
        retentionPercent: 4,
      }),
    ).rejects.toThrow('milestone_sum_invalid')
  })

  test('accepts valid policy values', async () => {
    const result = await upsertPaymentPlan('proj-hk-001', {
      scheduleTemplate: '40-30-20-10',
      totalContractValue: 100000,
      upfrontCapPercent: 40,
      retentionPercent: 10,
    })

    expect(result.paymentPlan.upfrontCapPercent).toBe(40)
    expect(result.paymentPlan.retentionPercent).toBe(10)
  })
})
