/**
 * Contract: Workflow Step Status
 *
 * 描述：定义三大流程步骤完成状态的数据契约。
 * 当前实现：从 localStorage 键推断（mock-first）。
 * 未来真实集成：替换为后端 API 返回的用户项目状态对象，字段名和语义保持不变。
 *
 * 可替换性保证：
 * - `WorkflowStepStatus` 类型字段不得在实现层随意新增/删除（需更新本契约）
 * - 任何消费此契约的组件仅通过 `useWorkflowStepStatus()` hook 取数据，不直接读 localStorage
 */

export interface WorkflowStepStatus {
  /** 面积计算（Floorplan 分析）是否完成 */
  areaCalcDone: boolean
  /** 选择装修方案是否完成 */
  renovationDone: boolean
  /** 预算报价是否完成 */
  budgetDone: boolean
  /**
   * 派生字段：项目尚未开始（三步全部未完成）
   * = !areaCalcDone && !renovationDone && !budgetDone
   */
  projectNotStarted: boolean
}

/**
 * Mock 实现的 localStorage 键映射
 * 真实 API 集成时，这些键会被 API 响应字段替换，不会暴露给消费者
 */
export const WORKFLOW_STEP_STORAGE_KEYS = {
  areaCalc: 'active-budget-analysis',
  renovation: 'selection-to-budget-payload',
  budget: 'budget-quote-saved',
} as const

/**
 * Mock factory：用于测试和 Storybook
 */
export function createMockWorkflowStepStatus(
  overrides: Partial<WorkflowStepStatus> = {},
): WorkflowStepStatus {
  const base: WorkflowStepStatus = {
    areaCalcDone: false,
    renovationDone: false,
    budgetDone: false,
    projectNotStarted: true,
    ...overrides,
  }
  // 重新计算派生字段（除非被覆盖）
  if (!('projectNotStarted' in overrides)) {
    base.projectNotStarted = !base.areaCalcDone && !base.renovationDone && !base.budgetDone
  }
  return base
}

/**
 * 预置 mock 场景
 */
export const WORKFLOW_STEP_MOCKS = {
  /** 项目未开始（三步全未完成） */
  notStarted: createMockWorkflowStepStatus(),

  /** 仅完成面积计算 */
  areaCalcOnly: createMockWorkflowStepStatus({ areaCalcDone: true }),

  /** 完成前两步 */
  twoStepsDone: createMockWorkflowStepStatus({ areaCalcDone: true, renovationDone: true }),

  /** 三步全部完成 */
  allDone: createMockWorkflowStepStatus({
    areaCalcDone: true,
    renovationDone: true,
    budgetDone: true,
  }),
} as const
