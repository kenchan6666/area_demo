import { beforeEach, describe, expect, it } from 'vitest'

import { retentionMockService } from '../../../src/features/acceptance-center/services/retentionMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('manual override approvals', () => {
  beforeEach(() => {
    resetDb()
  })

  it('requires both owner and admin finance approvals', async () => {
    const request = await retentionMockService.requestManualReleaseOverride(
      'accept-case-hk-001',
      'contractor-001',
      'Urgent settlement',
    )

    const first = await retentionMockService.approveManualReleaseOverride(request.overrideRequestId, 'owner', 'owner-001')
    expect(first.approvalState).toBe('pending_approvals')

    const second = await retentionMockService.approveManualReleaseOverride(request.overrideRequestId, 'admin_finance', 'admin-001')
    expect(second.approvalState).toBe('approved')
  })
})
