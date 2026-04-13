export interface WorkflowStepStatus {
  areaCalcDone: boolean
  renovationDone: boolean
  budgetDone: boolean
  projectNotStarted: boolean
}

export interface AreaCalcStepData {
  totalAreaSqft: number
  totalAreaPing: number
  roomCount: number
}

export interface RenovationStepData {
  selectedItemCount: number
}

export interface BudgetStepData {
  totalAmount: number
}

export interface WorkflowStepData {
  areaCalc: AreaCalcStepData | null
  renovation: RenovationStepData | null
  budget: BudgetStepData | null
}

function safeParseJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function useWorkflowStepStatus(projectId?: string): WorkflowStepStatus & { stepData: WorkflowStepData } {
  const areaKey = projectId ? `active-budget-analysis-${projectId}` : 'active-budget-analysis'
  const selectionKey = projectId ? `selection-to-budget-payload-${projectId}` : 'selection-to-budget-payload'
  const budgetKey = projectId ? `budget-quote-saved-${projectId}` : 'budget-quote-saved'

  const areaCalcRaw = safeParseJson<{
    rooms?: unknown[]
    total_area_sqft?: number
    total_area_ping?: number
  }>(areaKey)

  const renovationRaw = safeParseJson<{
    rows?: unknown[]
    summary?: { selected_count?: number; effective_selected_count?: number; total_amount?: number }
  }>(selectionKey)

  const areaCalcDone = areaCalcRaw !== null
  const renovationDone = renovationRaw !== null
  const budgetDone = localStorage.getItem(budgetKey) === '1'

  const areaCalcData: AreaCalcStepData | null = areaCalcRaw
    ? {
        totalAreaSqft: areaCalcRaw.total_area_sqft ?? 0,
        totalAreaPing: areaCalcRaw.total_area_ping ?? 0,
        roomCount: areaCalcRaw.rooms?.length ?? 0,
      }
    : null

  const renovationData: RenovationStepData | null = renovationRaw
    ? {
        selectedItemCount:
          renovationRaw.summary?.effective_selected_count ??
          renovationRaw.summary?.selected_count ??
          renovationRaw.rows?.length ??
          0,
      }
    : null

  const budgetData: BudgetStepData | null =
    budgetDone && renovationRaw?.summary?.total_amount != null
      ? { totalAmount: renovationRaw.summary.total_amount }
      : null

  return {
    areaCalcDone,
    renovationDone,
    budgetDone,
    projectNotStarted: !areaCalcDone && !renovationDone && !budgetDone,
    stepData: {
      areaCalc: areaCalcData,
      renovation: renovationData,
      budget: budgetData,
    },
  }
}
