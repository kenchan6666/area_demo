import { describe, expect, test } from 'vitest'

import { buildRetentionUntil } from '../../../src/features/payments/services/retentionPolicy'

describe('retention policy', () => {
  test('computes retention at least seven years after base date', () => {
    const base = '2026-01-01T00:00:00.000Z'
    const retention = buildRetentionUntil(base)

    const years = (new Date(retention).getTime() - new Date(base).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    expect(years).toBeGreaterThanOrEqual(7)
  })
})
