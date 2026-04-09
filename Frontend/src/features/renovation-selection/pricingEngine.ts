import type { AnalyzeResponse } from '../../types/domain'
import type { ModuleKey, RenovationCatalogItem, RenovationSelectionItem } from './types'

const INTEGER_UNITS = new Set(['项', '套', '个', '间', '块', '张', '幅'])
const ONE_DECIMAL_UNITS = new Set(['米'])

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function normalizeQuantityByUnit(unit: string, quantity: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) return 0
  if (INTEGER_UNITS.has(unit)) return Math.floor(quantity)
  if (ONE_DECIMAL_UNITS.has(unit)) return Math.round(quantity * 10) / 10
  return Math.round(quantity * 100) / 100
}

export function resolveAreaForModule(
  moduleKey: ModuleKey,
  analysis: AnalyzeResponse,
  roomAreas: Record<ModuleKey, number>,
): number {
  if (moduleKey === 'water' || moduleKey === 'electric' || moduleKey === 'direct_cost') {
    return analysis.total_area_input ?? analysis.total_area_sqft ?? 0
  }
  return roomAreas[moduleKey] ?? 0
}

export function computeInitialQuantity(
  item: RenovationCatalogItem,
  moduleKey: ModuleKey,
  analysis: AnalyzeResponse,
  roomAreas: Record<ModuleKey, number>,
): number {
  if (item.unit === '平方米') {
    return roundMoney(resolveAreaForModule(moduleKey, analysis, roomAreas))
  }
  return 0
}

export function computeAmount(item: RenovationSelectionItem): number {
  if (!item.selected) return 0
  return roundMoney(item.unitPrice * item.quantity)
}

export function isValidManualQuantity(item: RenovationSelectionItem): boolean {
  if (item.unit === '平方米') return item.quantity >= 0
  return item.selected ? item.quantity > 0 : item.quantity >= 0
}

export function summarizeSelection(items: RenovationSelectionItem[]): {
  selectedCount: number
  effectiveSelectedCount: number
  totalAmount: number
} {
  let selectedCount = 0
  let effectiveSelectedCount = 0
  let totalAmount = 0

  for (const item of items) {
    if (item.selected) {
      selectedCount += 1
      if (item.quantity > 0) {
        effectiveSelectedCount += 1
        totalAmount += computeAmount(item)
      }
    }
  }

  return {
    selectedCount,
    effectiveSelectedCount,
    totalAmount: roundMoney(totalAmount),
  }
}
