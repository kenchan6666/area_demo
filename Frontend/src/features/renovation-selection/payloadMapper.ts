import type { AnalyzeResponse, SelectionToBudgetPayload, SelectionToBudgetRow } from '../../types/domain'
import { summarizeSelection } from './pricingEngine'
import type { RenovationSelectionItem } from './types'

export function toSelectionToBudgetPayload(
  analysis: AnalyzeResponse,
  items: RenovationSelectionItem[],
): SelectionToBudgetPayload {
  const rows: SelectionToBudgetRow[] = items
    .filter((item) => item.selected && item.quantity > 0)
    .map((item) => ({
      option_id: item.id,
      module_id: item.moduleKey,
      module_name: resolveModuleName(item.moduleKey),
      item_name: item.itemName,
      unit: item.unit,
      unit_price: item.unitPrice,
      quantity: item.quantity,
      tier: item.tier,
      amount: Math.round(item.unitPrice * item.quantity * 100) / 100,
    }))

  const summary = summarizeSelection(items)

  return {
    analysis_id: analysis.analysis_id,
    total_area: {
      value: analysis.total_area_input ?? analysis.total_area_sqft ?? 0,
      unit: 'sqft',
    },
    rows,
    summary: {
      selected_count: summary.selectedCount,
      effective_selected_count: summary.effectiveSelectedCount,
      total_amount: summary.totalAmount,
      can_enter_budget: summary.effectiveSelectedCount > 0,
    },
  }
}

function resolveModuleName(moduleId: string): string {
  switch (moduleId) {
    case 'direct_cost':
      return '直接费用'
    case 'water':
      return '水工程'
    case 'electric':
      return '电工程'
    case 'living_dining':
      return '客厅餐厅'
    case 'master_bed':
      return '主卧'
    case 'secondary_bed':
      return '次卧'
    case 'kitchen':
      return '厨房'
    case 'bathroom':
      return '卫生间'
    case 'balcony':
      return '阳台'
    default:
      return moduleId
  }
}
