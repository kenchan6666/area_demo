import { useUiStore } from '../../../app/store'
import { resolveFeatureCatalogMessage } from '../../../i18n/featureCatalog'
import type { OwnerBudgetFixture } from '../../dashboard/ownerFixtures'

type BudgetStatusCardProps = {
  budget: OwnerBudgetFixture
}

export function BudgetStatusCard({ budget }: BudgetStatusCardProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const isLocked = budget.isLocked

  return (
    <article className="portal-card" data-testid="owner-budget-card">
      <h3>{resolveFeatureCatalogMessage('budgetCardTitle', locale)}</h3>
      <p>
        {resolveFeatureCatalogMessage('budgetVarianceSummary', locale).replace('{variance}', budget.variancePercent.toFixed(1))}
      </p>
      <p>{budget.lockLabel}</p>
      <div className="status-row">
        <span className={`status-pill ${budget.isLocked ? 'warning' : ''}`}>
          {budget.isLocked
            ? resolveFeatureCatalogMessage('budgetStatusLocked', locale)
            : resolveFeatureCatalogMessage('budgetStatusEditable', locale)}
        </span>
        <button type="button" className="budget-cta" disabled={isLocked} data-testid="edit-budget-action">
          {resolveFeatureCatalogMessage('budgetEditAction', locale)}
        </button>
        <button
          type="button"
          className="budget-cta"
          disabled={isLocked}
          data-testid="sign-contract-action"
        >
          {resolveFeatureCatalogMessage('budgetSignContractAction', locale)}
        </button>
      </div>
      {isLocked ? <p data-testid="budget-locked-note">{resolveFeatureCatalogMessage('budgetLockedNote', locale)}</p> : null}
    </article>
  )
}
