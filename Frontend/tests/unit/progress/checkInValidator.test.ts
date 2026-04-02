import { describe, expect, it } from 'vitest'

import { validateCheckIn } from '../../../src/features/progress/services/checkInValidator'

describe('checkInValidator', () => {
  it('requires percent, media, and timestamp', () => {
    const result = validateCheckIn({
      projectId: 'proj-hk-001',
      itemCode: 'masonry',
      progressPercent: 120,
      mediaList: [],
      updatedAt: '',
      comment: '',
    })
    expect(result.valid).toBe(false)
    expect(result.errors).toHaveLength(3)
  })

  it('accepts valid check-in', () => {
    const result = validateCheckIn({
      projectId: 'proj-hk-001',
      itemCode: 'masonry',
      progressPercent: 55,
      mediaList: [{ type: 'photo', url: 'mock://photo' }],
      updatedAt: '2026-06-08T18:05:00+08:00',
      comment: '',
    })
    expect(result.valid).toBe(true)
  })
})
