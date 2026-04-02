import { describe, expect, it } from 'vitest'

import { assertCalendarMode, isCalendarMode } from '../../../src/features/progress/types/calendarMode'

describe('calendarMode', () => {
  it('accepts supported modes', () => {
    expect(isCalendarMode('fixed_45')).toBe(true)
    expect(isCalendarMode('holiday_extend')).toBe(true)
  })

  it('rejects unsupported modes', () => {
    expect(isCalendarMode('legacy')).toBe(false)
    expect(() => assertCalendarMode('legacy')).toThrow('Unsupported calendar mode')
  })
})
