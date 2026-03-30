import type {
  AnalyzeResponse,
  BudgetAliasMapItem,
  BudgetEstimateRequest,
  BudgetEstimateResponse,
  BudgetLevel,
  BudgetUnitCostRuleItem,
  BudgetWorkBreakdownRuleItem,
} from '../types/domain'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

export function buildBudgetRequestFromAnalyze(
  analyze: AnalyzeResponse,
  level: BudgetLevel,
): BudgetEstimateRequest {
  const rooms = analyze.rooms.map((room, index) => ({
    room_id: `${analyze.analysis_id}-${index}`,
    name: room.name,
    area: {
      value: room.area_sqft ?? 0,
      unit: 'sqft' as const,
    },
  }))
  return {
    analysis_id: analyze.analysis_id,
    level,
    currency: 'HKD',
    reference_mode: 'unit_cost_table',
    rooms,
    alias_map: [],
    unit_cost_rules: [],
    work_breakdown_rules: [],
    actual_quotes: [],
  }
}

export async function estimateBudget(payload: BudgetEstimateRequest): Promise<BudgetEstimateResponse> {
  const response = await fetch(`${API_BASE}/api/budget/estimate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = (await response.json().catch(() => ({}))) as BudgetEstimateResponse & { detail?: string }
  if (!response.ok) {
    throw new Error(result.detail ?? `预算计算失败：HTTP ${response.status}`)
  }
  return result
}

export async function fetchBudgetDefaults(): Promise<{
  alias_map: BudgetAliasMapItem[]
  unit_cost_rules: BudgetUnitCostRuleItem[]
  work_breakdown_rules: BudgetWorkBreakdownRuleItem[]
}> {
  const response = await fetch(`${API_BASE}/api/budget/defaults`)
  const result = (await response.json().catch(() => ({}))) as {
    alias_map: BudgetAliasMapItem[]
    unit_cost_rules: BudgetUnitCostRuleItem[]
    work_breakdown_rules: BudgetWorkBreakdownRuleItem[]
    detail?: string
  }
  if (!response.ok) {
    throw new Error(result.detail ?? `获取预算默认规则失败：HTTP ${response.status}`)
  }
  return result
}
