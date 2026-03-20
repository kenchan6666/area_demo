import { BudgetStatusCard } from '../../budget/components/BudgetStatusCard'
import { ProgressStatusCard } from '../../progress/components/ProgressStatusCard'
import type { OwnerBudgetFixture, OwnerProgressFixture } from '../ownerFixtures'

type OwnerSummaryCardsProps = {
  budget: OwnerBudgetFixture
  progress: OwnerProgressFixture
}

export function OwnerSummaryCards({ budget, progress }: OwnerSummaryCardsProps) {
  return (
    <section className="card-grid" data-testid="owner-summary-cards">
      <ProgressStatusCard progress={progress} />
      <BudgetStatusCard budget={budget} />
    </section>
  )
}
