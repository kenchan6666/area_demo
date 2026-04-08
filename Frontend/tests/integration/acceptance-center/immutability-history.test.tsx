import { beforeEach, describe, expect, it } from 'vitest'

import { acceptanceMockService } from '../../../src/features/acceptance-center/services/acceptanceMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('immutability after final signoff', () => {
  beforeEach(() => {
    resetDb()
  })

  it('rejects mutation after owner sign-off closes case', async () => {
    await acceptanceMockService.recordAcceptanceDecision('accept-case-hk-001', 'accepted_with_defects')
    await acceptanceMockService.addAcceptanceSignature('accept-case-hk-001', 'owner', 'owner-001', 'accepted_with_defects')

    await expect(
      acceptanceMockService.updateChecklistItemOutcome('item-001', 'minor_defect'),
    ).rejects.toMatchObject({ code: 'immutable_history_violation' })
  })
})
