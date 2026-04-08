import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'

export function MilestonePlanPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card" data-testid="milestone-plan-page">
      <h3>{resolveMessage('paymentsMilestonePlanTitle', locale, 'ui')}</h3>
      <p>{resolveMessage('paymentsMilestonePlanIntro', locale, 'ui')}</p>
    </section>
  )
}
