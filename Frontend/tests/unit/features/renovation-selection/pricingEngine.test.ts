import { describe, expect, it } from 'vitest'
import { computeAmount, normalizeQuantityByUnit, summarizeSelection } from '../../../../src/features/renovation-selection/pricingEngine'
import type { RenovationSelectionItem } from '../../../../src/features/renovation-selection/types'

function makeItem(overrides: Partial<RenovationSelectionItem> = {}): RenovationSelectionItem {
  return {
    id: 'x',
    moduleKey: 'direct_cost',
    itemName: '成品保护费',
    unit: '项',
    unitPrice: 12.345,
    notes: '',
    quantityMode: 'manual',
    selected: true,
    tier: 'medium',
    quantity: 1,
    ...overrides,
  }
}

describe('pricingEngine', () => {
  it('normalizes integer units to integers', () => {
    expect(normalizeQuantityByUnit('项', 3.8)).toBe(3)
    expect(normalizeQuantityByUnit('个', 2.2)).toBe(2)
  })

  it('normalizes meter units to one decimal', () => {
    expect(normalizeQuantityByUnit('米', 3.36)).toBe(3.4)
  })

  it('rounds amount to 2 decimals', () => {
    expect(computeAmount(makeItem({ quantity: 2 }))).toBe(24.69)
  })

  it('counts effective items by selected + quantity > 0', () => {
    const summary = summarizeSelection([
      makeItem({ selected: true, quantity: 2 }),
      makeItem({ id: '2', selected: true, quantity: 0 }),
      makeItem({ id: '3', selected: false, quantity: 3 }),
    ])
    expect(summary.selectedCount).toBe(2)
    expect(summary.effectiveSelectedCount).toBe(1)
    expect(summary.totalAmount).toBe(24.69)
  })
})
