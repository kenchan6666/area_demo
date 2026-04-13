/**
 * Contract: Project Progress Summary
 *
 * 描述：定义 Dashboard 饼图所需的项目进度摘要数据契约。
 * 当前实现：消费现有 `useProgressTrackingState()` hook 的 mock timeline 数据，
 *           计算 WorkItemTimeline[].status === 'completed' 的比例。
 * 未来真实集成：替换为后端 progress summary API（如 GET /api/projects/{id}/progress-summary），
 *               字段语义保持不变。
 *
 * 可替换性保证：
 * - `ProjectProgressSummary` 类型不依赖具体实现（mock 还是 API）
 * - 任何消费此契约的组件不直接读取 WorkItemTimeline，只通过 summary 消费
 */

export interface ProjectProgressSummary {
  /** 已完成工序数量（WorkItemTimeline.status === 'completed' 的数量） */
  completedCount: number
  /** 工序总数量 */
  totalCount: number
  /**
   * 完成比例，范围 [0, 1]
   * totalCount === 0 时固定为 0
   */
  completionRate: number
  /**
   * 是否有有效数据（totalCount > 0）
   * false 时 Dashboard 显示"暂无进度数据"，而非空饼图
   */
  hasData: boolean
}

/**
 * 从 WorkItemTimeline 数组计算 ProjectProgressSummary 的纯函数
 * 供 hook 实现和测试共用
 */
export function computeProjectProgressSummary(
  workItems: Array<{ status: string }>,
): ProjectProgressSummary {
  const totalCount = workItems.length
  const completedCount = workItems.filter((w) => w.status === 'completed').length
  return {
    completedCount,
    totalCount,
    completionRate: totalCount > 0 ? completedCount / totalCount : 0,
    hasData: totalCount > 0,
  }
}

/**
 * Mock factory：用于测试和 Storybook
 */
export function createMockProjectProgressSummary(
  completedCount: number,
  totalCount: number,
): ProjectProgressSummary {
  return {
    completedCount,
    totalCount,
    completionRate: totalCount > 0 ? completedCount / totalCount : 0,
    hasData: totalCount > 0,
  }
}

/**
 * 预置 mock 场景
 */
export const PROJECT_PROGRESS_MOCKS = {
  /** 无数据（时间线尚未生成） */
  noData: createMockProjectProgressSummary(0, 0),

  /** 0% 完成（有工序但全未完成） */
  zeroPercent: createMockProjectProgressSummary(0, 12),

  /** 约 33% 完成 */
  oneThird: createMockProjectProgressSummary(4, 12),

  /** 约 67% 完成 */
  twoThirds: createMockProjectProgressSummary(8, 12),

  /** 100% 完成 */
  complete: createMockProjectProgressSummary(12, 12),
} as const
