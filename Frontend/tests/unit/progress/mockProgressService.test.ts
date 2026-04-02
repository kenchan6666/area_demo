import { describe, expect, it } from 'vitest'

import { generateMockTimeline } from '../../../src/features/progress/services/mockProgressService'
import { DEFAULT_TIMELINE_REQUEST } from '../../../src/features/progress/services/mockFixtures'

describe('mockProgressService', () => {
  it('returns contract-shaped timeline payload', async () => {
    const response = await generateMockTimeline(DEFAULT_TIMELINE_REQUEST)
    expect(response.chartTitle).toContain('香港家居裝修工程進度表')
    expect(response.totalCalendarDays).toBe(45)
    expect(response.workItems).toHaveLength(15)
    expect(response.dailyGrid.length).toBe(15 * 45)
  })
})
