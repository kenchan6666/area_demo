import type { OwnerBudgetFixture } from '../../dashboard/ownerFixtures'

type BudgetStatusCardProps = {
  budget: OwnerBudgetFixture
}

export function BudgetStatusCard({ budget }: BudgetStatusCardProps) {
  return (
    <article className="portal-card" data-testid="owner-budget-card">
      <h3>Budget Protection</h3>
      <p>
        Current variance: {budget.variancePercent.toFixed(1)}% against reference baseline.
      </p>
      <p>{budget.lockLabel}</p>
      <div className="status-row">
        <span className={`status-pill ${budget.isLocked ? 'warning' : ''}`}>
          {budget.isLocked ? 'Locked' : 'Editable'}
        </span>
        <button type="button" className="budget-cta">
          {budget.extraWorkCta}
        </button>
      </div>
    </article>
  )
}
