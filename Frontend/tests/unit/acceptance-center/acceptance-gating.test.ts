import { beforeEach, describe, expect, it } from 'vitest'

import { acceptanceMockService } from '../../../src/features/acceptance-center/services/acceptanceMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('acceptance gating', () => {
  beforeEach(() => {
    resetDb()
  })

  it('blocks accepted decision when major defects are unresolved', async () => {
    const result = await acceptanceMockService.recordAcceptanceDecision('accept-case-hk-001', 'accepted')
    expect(result.blockingIssues).toContain('major_defect_unresolved')
  })
})
