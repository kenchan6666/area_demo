import { beforeEach, describe, expect, it } from 'vitest'

import { closeoutMockService } from '../../../src/features/acceptance-center/services/closeoutMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('warranty reminders', () => {
  beforeEach(() => {
    resetDb()
  })

  it('returns configured reminder schedule', async () => {
    const reminders = await closeoutMockService.getWarrantyReminders('proj-hk-001')
    expect(reminders.length).toBeGreaterThan(0)
    expect(reminders[0].daysToExpiry).toBeTypeOf('number')
  })
})
