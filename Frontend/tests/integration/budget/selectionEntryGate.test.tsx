import { describe, expect, it } from 'vitest'
import { summarizeSelection } from '../../../src/features/renovation-selection/pricingEngine'
import type { RenovationSelectionItem } from '../../../src/features/renovation-selection/types'

function row(overrides: Partial<RenovationSelectionItem> = {}): RenovationSelectionItem {
  return {
    id: 'x',
    moduleKey: 'water',
    itemName: '厨房水管铺设',
    unit: '间',
    unitPrice: 100,
    quantityMode: 'manual',
    selected: false,
    tier: 'medium',
    quantity: 0,
    ...overrides,
  }
}

describe('selection entry gate', () => {
  it('blocks when all selected items have zero quantity', () => {
    const summary = summarizeSelection([row({ selected: true, quantity: 0 })])
    expect(summary.effectiveSelectedCount).toBe(0)
  })

  it('allows when at least one item is selected with quantity > 0', () => {
    const summary = summarizeSelection([
      row({ id: '1', selected: true, quantity: 0 }),
      row({ id: '2', selected: true, quantity: 2 }),
    ])
    expect(summary.effectiveSelectedCount).toBe(1)
  })
})
