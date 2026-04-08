import { beforeEach, describe, expect, it } from 'vitest'

import { acceptanceMockService } from '../../../src/features/acceptance-center/services/acceptanceMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('checklist summary updates', () => {
  beforeEach(() => {
    resetDb()
  })

  it('updates checklist item outcome and summary', async () => {
    const result = await acceptanceMockService.updateChecklistItemOutcome('item-003', 'pass')
    expect(result.checklistItem.outcome).toBe('pass')
    expect(result.checklistSummary.passCount).toBeGreaterThanOrEqual(1)
  })
})
