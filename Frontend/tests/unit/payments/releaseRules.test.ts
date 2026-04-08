import { beforeEach, describe, expect, test } from 'vitest'

import { requestMilestoneRelease } from '../../../src/features/payments/services/paymentMockService'
import { resetPaymentsStore, setMilestones } from '../../../src/features/payments/state/paymentsStore'

describe('release eligibility rules', () => {
  beforeEach(() => {
    resetPaymentsStore()
  })

  test('blocks release when acceptance is not approved', async () => {
    const result = await requestMilestoneRelease('ms-002', 'contractor-001')
    expect(result.releaseCheck.canProceed).toBe(false)
    expect(result.releaseCheck.reasons).toContain('acceptance_required_for_release')
  })

  test('blocks release when major defect is open', async () => {
    resetPaymentsStore()
    setMilestones([
      {
        id: 'ms-defect',
        paymentPlanId: 'plan-hk-001',
        stageCode: 'paint',
        stageLabel: 'Paint',
        sequence: 3,
        expectedDate: '2026-06-01',
        percentOfTotal: 20,
        amount: 40000,
        acceptanceStatus: 'accepted',
        releaseStatus: 'scheduled',
        requiresHomeownerApproval: true,
        isRetentionMilestone: false,
        hasOpenMajorDefect: true,
        riskLevel: 'high',
        riskReasonCodes: ['major-defect-block'],
        disputeOpen: false,
      },
    ])

    const result = await requestMilestoneRelease('ms-defect', 'contractor-001')
    expect(result.releaseCheck.reasons).toContain('major_defects_block_final_payment')
  })
})
