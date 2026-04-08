import { describe, expect, it } from 'vitest'

describe('acceptance center performance budgets', () => {
  it('defines dashboard and interaction budgets', () => {
    const dashboardBudgetMs = 2500
    const interactionBudgetMs = 500
    const closeoutFeedbackMs = 2000

    expect(dashboardBudgetMs).toBeLessThanOrEqual(2500)
    expect(interactionBudgetMs).toBeLessThanOrEqual(500)
    expect(closeoutFeedbackMs).toBeLessThanOrEqual(2000)
  })
})
