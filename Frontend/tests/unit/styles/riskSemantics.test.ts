import { describe, expect, it } from 'vitest'

import { getRiskAnimationDurationMs, getRiskSemanticToken } from '../../../src/styles/riskSemantics'

describe('riskSemantics', () => {
  it('returns deterministic semantic token for safe state', () => {
    expect(getRiskSemanticToken('safe')).toEqual({
      colorHex: '#1a7f37',
      iconName: 'check-circle',
      animation: 'none',
    })
  })

  it('returns deterministic semantic token for warning and critical states', () => {
    expect(getRiskSemanticToken('warning')).toEqual({
      colorHex: '#f29900',
      iconName: 'warning',
      animation: 'subtle-glow',
    })

    expect(getRiskSemanticToken('critical')).toEqual({
      colorHex: '#d93025',
      iconName: 'alert',
      animation: 'pulse',
    })
  })

  it('uses unified 0.3 second animation duration', () => {
    expect(getRiskAnimationDurationMs()).toBe(300)
  })
})
