import { describe, expect, it } from 'vitest'

import { buildDateGrid } from '../../../src/features/progress/services/gridGenerator'

describe('gridGenerator', () => {
  it('builds fixed 45-day grid', () => {
    const grid = buildDateGrid('2026-06-01', 'fixed_45', [])
    expect(grid).toHaveLength(45)
    expect(grid[0]).toBe('2026-06-01')
  })

  it('keeps 45 working slots in holiday-extend mode', () => {
    const grid = buildDateGrid('2026-06-01', 'holiday_extend', ['2026-07-01'])
    expect(grid).toHaveLength(45)
    expect(grid.includes('2026-07-01')).toBe(false)
  })
})
