import { beforeEach, describe, expect, it } from 'vitest'

import { defectMockService } from '../../../src/features/acceptance-center/services/defectMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('defect creation', () => {
  beforeEach(() => {
    resetDb()
  })

  it('creates defect when media is provided', async () => {
    const result = await defectMockService.createDefect('accept-case-hk-001', {
      room: 'Kitchen',
      category: 'cabinetry',
      description: 'Cabinet hinge noise',
      severity: 'minor',
      repairDeadline: '2026-04-12',
      assigneeId: 'contractor-001',
      media: [{ mediaType: 'photo', uri: 'mock://hinge.jpg', capturedAt: new Date().toISOString() }],
    })

    expect(result.defect.defectId).toBeTruthy()
    expect(result.media.length).toBe(1)
  })
})
