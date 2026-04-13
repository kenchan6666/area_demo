import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'

export function ContractorProfilePage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card" data-testid="contractor-profile-page">
      <h2>{resolveMessage('contractorProfileTitle', locale, 'ui')}</h2>
      <p data-testid="contractor-credit-level">{resolveMessage('contractorCreditLevel', locale, 'ui')}</p>
      <p data-testid="contractor-br-status">{resolveMessage('contractorBrStatus', locale, 'ui')}</p>
      <p data-testid="contractor-completion-metrics">{resolveMessage('contractorCompletionMetrics', locale, 'ui')}</p>
      <p data-testid="contractor-risk-review">{resolveMessage('contractorRiskReview', locale, 'ui')}</p>
    </section>
  )
}
