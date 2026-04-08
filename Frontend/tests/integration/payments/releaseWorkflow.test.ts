import { beforeEach, describe, expect, test } from 'vitest'

import { approveMilestoneRelease, requestMilestoneRelease } from '../../../src/features/payments/services/paymentMockService'
import { confirmReleaseOverride, requestReleaseOverride } from '../../../src/features/payments/services/disputeMockService'
import { resetPaymentsStore } from '../../../src/features/payments/state/paymentsStore'

describe('release workflow approval and override', () => {
  beforeEach(() => {
    resetPaymentsStore()
  })

  test('homeowner approval removes homeowner approval blocker', async () => {
    const before = await requestMilestoneRelease('ms-001', 'contractor-001')
    expect(before.releaseCheck.reasons).toContain('homeowner_approval_required')

    await approveMilestoneRelease('ms-001', 'owner-001')

    const after = await requestMilestoneRelease('ms-001', 'contractor-001')
    expect(after.releaseCheck.reasons).not.toContain('homeowner_approval_required')
  })

  test('override requires two distinct admin confirmations', () => {
    const request = requestReleaseOverride('ms-002', 'admin-001', 'urgent repair continuity')

    const first = confirmReleaseOverride(request.overrideRequestId, 'admin-001')
    expect(first.status).toBe('pending_dual_confirmation')

    const second = confirmReleaseOverride(request.overrideRequestId, 'admin-002')
    expect(second.status).toBe('approved')
    expect(second.confirmations).toHaveLength(2)
  })
})
