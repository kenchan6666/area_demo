import { describe, expect, test } from 'vitest'

import { evaluatePaymentRisk } from '../../../src/features/payments/services/riskModel'

describe('risk indicator thresholds', () => {
  test('returns high risk on >= 60% ratio', () => {
    const result = evaluatePaymentRisk({
      paidRatioBeforePrecompletion: 0.6,
      hasOpenDispute: false,
      hasUnresolvedMajorDefect: false,
    })

    expect(result.level).toBe('high')
    expect(result.reasonCodes).toContain('high-precompletion-paid-ratio')
  })

  test('returns medium risk for 40%-59% ratio with no blockers', () => {
    const result = evaluatePaymentRisk({
      paidRatioBeforePrecompletion: 0.5,
      hasOpenDispute: false,
      hasUnresolvedMajorDefect: false,
    })

    expect(result.level).toBe('medium')
  })

  test('returns high risk when dispute is open', () => {
    const result = evaluatePaymentRisk({
      paidRatioBeforePrecompletion: 0.2,
      hasOpenDispute: true,
      hasUnresolvedMajorDefect: false,
    })

    expect(result.level).toBe('high')
    expect(result.reasonCodes).toContain('open-dispute-hold')
  })
})
