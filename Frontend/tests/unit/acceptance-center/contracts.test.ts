import { describe, expect, it, beforeEach } from 'vitest'

import { acceptanceMockService } from '../../../src/features/acceptance-center/services/acceptanceMockService'
import { defectMockService } from '../../../src/features/acceptance-center/services/defectMockService'
import { resetAcceptanceEvents } from '../../../src/features/acceptance-center/state/eventTimeline'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('acceptance-center contract shapes', () => {
  beforeEach(() => {
    resetDb()
    resetAcceptanceEvents()
  })

  it('returns dashboard contract with readiness and payment status', async () => {
    const data = await acceptanceMockService.getAcceptanceDashboard('proj-hk-001')
    expect(data.readinessSummary).toBeDefined()
    expect(data.paymentStatus).toBeDefined()
  })

  it('enforces media_required on defect creation', async () => {
    await expect(
      defectMockService.createDefect('accept-case-hk-001', {
        room: 'Kitchen',
        category: 'cabinetry',
        description: 'Gap misalignment',
        severity: 'minor',
        repairDeadline: '2026-04-09',
        assigneeId: 'contractor-001',
        media: [],
      }),
    ).rejects.toMatchObject({ code: 'media_required' })
  })
})
