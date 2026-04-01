import { describe, expect, it } from 'vitest'

import {
  aggregateRiskLevel,
  countByRiskLevel,
  riskColor,
  riskLabel,
  RISK_COLORS,
} from '../../../src/features/contract-management/services/riskMapping'

describe('riskMapping', () => {
  it('aggregates to red when any finding is red', () => {
    expect(aggregateRiskLevel([{ riskLevel: 'green' }, { riskLevel: 'red' }])).toBe('red')
  })

  it('aggregates to yellow when highest is yellow', () => {
    expect(aggregateRiskLevel([{ riskLevel: 'green' }, { riskLevel: 'yellow' }])).toBe('yellow')
  })

  it('aggregates to green when all findings are green', () => {
    expect(aggregateRiskLevel([{ riskLevel: 'green' }])).toBe('green')
  })

  it('returns green for empty findings', () => {
    expect(aggregateRiskLevel([])).toBe('green')
  })

  it('counts findings by risk level', () => {
    const counts = countByRiskLevel([
      { riskLevel: 'red' },
      { riskLevel: 'red' },
      { riskLevel: 'yellow' },
      { riskLevel: 'green' },
    ])
    expect(counts).toEqual({ red: 2, yellow: 1, green: 1 })
  })

  it('returns deterministic color for each level', () => {
    expect(riskColor('red')).toBe(RISK_COLORS.red)
    expect(riskColor('yellow')).toBe(RISK_COLORS.yellow)
    expect(riskColor('green')).toBe(RISK_COLORS.green)
  })

  it('returns zh-HK label for each risk level', () => {
    expect(riskLabel('red')).toBe('高風險')
    expect(riskLabel('yellow')).toBe('中風險')
    expect(riskLabel('green')).toBe('低風險')
  })
})
