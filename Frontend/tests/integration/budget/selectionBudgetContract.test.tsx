import { describe, expect, it } from 'vitest'
import { toSelectionToBudgetPayload } from '../../../src/features/renovation-selection/payloadMapper'
import type { AnalyzeResponse } from '../../../src/types/domain'
import type { RenovationSelectionItem } from '../../../src/features/renovation-selection/types'

const analysis: AnalyzeResponse = {
  analysis_id: 'a1',
  rooms: [],
  total_area_sqft: 92,
  total_area_ping: 10,
  mode: 'production',
}

function item(overrides: Partial<RenovationSelectionItem>): RenovationSelectionItem {
  return {
    id: 'i1',
    moduleKey: 'direct_cost',
    itemName: '成品保护费',
    unit: '平方米',
    unitPrice: 2.2,
    quantityMode: 'area_driven',
    selected: true,
    tier: 'medium',
    quantity: 92,
    ...overrides,
  }
}

describe('selection-to-budget contract', () => {
  it('includes only selected rows with quantity > 0', () => {
    const payload = toSelectionToBudgetPayload(analysis, [
      item({ id: 'a', quantity: 92, selected: true }),
      item({ id: 'b', quantity: 0, selected: true }),
      item({ id: 'c', quantity: 3, selected: false }),
    ])

    expect(payload.rows).toHaveLength(1)
    expect(payload.summary.selected_count).toBe(2)
    expect(payload.summary.effective_selected_count).toBe(1)
    expect(payload.summary.can_enter_budget).toBe(true)
  })
})
