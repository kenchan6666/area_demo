import { describe, expect, test } from 'vitest'

import { searchUsersByAdmin } from '../../../src/features/profile-center/services/adminMockService'
import { resetProfileCenterStore } from '../../../src/features/profile-center/state/profileCenterStore'

describe('admin directory performance', () => {
  test('returns filtered results well within the plan threshold', async () => {
    resetProfileCenterStore()
    const startedAt = performance.now()
    const result = await searchUsersByAdmin({
      query: 'Chan',
      page: 1,
      pageSize: 20,
    })
    const duration = performance.now() - startedAt

    expect(result.total).toBeGreaterThan(0)
    expect(duration).toBeLessThan(3000)
  })
})