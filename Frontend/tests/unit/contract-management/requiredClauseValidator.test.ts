import { describe, expect, it } from 'vitest'

import { canActivateContract, requiresPaymentRiskAcknowledgment, validateRequiredClauses } from '../../../src/features/contract-management/services/requiredClauseValidator'

describe('requiredClauseValidator', () => {
  it('reports missing required clauses', () => {
    const result = validateRequiredClauses({
      scopeItems: [],
      paymentMilestones: [],
      insuranceText: '',
      warrantyMonths: 0,
      disputePath: [],
    })

    expect(result.isComplete).toBe(false)
    expect(result.missing).toEqual(['scope', 'payment', 'warranty', 'insurance', 'disputePath'])
  })

  it('requires payment acknowledgment when threshold exceeds 60%', () => {
    expect(requiresPaymentRiskAcknowledgment([{ paymentId: '1', label: '首期', percentage: 30, cumulativePercentage: 70 }])).toBe(true)
  })

  it('activates only when both signatures and acknowledgment are complete', () => {
    expect(
      canActivateContract(
        [
          { partyRole: 'owner', signed: true, signedAt: '2026-03-30' },
          { partyRole: 'contractor', signed: true, signedAt: '2026-03-30' },
        ],
        true,
        true,
      ),
    ).toBe(true)
  })
})