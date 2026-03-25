import { BudgetStatusCard } from '../../budget/components/BudgetStatusCard'
import { ProgressStatusCard } from '../../progress/components/ProgressStatusCard'
import type { OwnerBudgetFixture, OwnerContractorFixture, OwnerProgressFixture } from '../ownerFixtures'
import { ContractorInfoCard } from './ContractorInfoCard'

type OwnerSummaryCardsProps = {
  budget: OwnerBudgetFixture
  progress: OwnerProgressFixture
  contractor: OwnerContractorFixture
}

export function OwnerSummaryCards({ budget, progress, contractor }: OwnerSummaryCardsProps) {
  return (
    <section className="card-grid" data-testid="owner-summary-cards">
      <ProgressStatusCard progress={progress} />
      <BudgetStatusCard budget={budget} />
      <ContractorInfoCard contractor={contractor} />
    </section>
  )
}
