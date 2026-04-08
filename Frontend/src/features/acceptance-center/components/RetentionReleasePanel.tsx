import { useUiStore } from '../../../app/store'
import { resolveAcceptanceReleaseStateLabel, resolveMessage } from '../../../i18n/messages'

type Props = {
  finalPaymentBlocked: boolean
  releaseState: 'blocked' | 'partial_released' | 'fully_released'
  onEvaluate: () => Promise<void>
}

export function RetentionReleasePanel({ finalPaymentBlocked, releaseState, onEvaluate }: Props) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card" data-testid="retention-release-panel">
      <h3>{resolveMessage('acceptanceRetentionTitle', locale, 'ui')}</h3>
      <p>{resolveMessage('acceptanceFinalPaymentBlocked', locale, 'ui')}: {String(finalPaymentBlocked)}</p>
      <p>{resolveMessage('acceptanceReleaseState', locale, 'ui')}: {resolveAcceptanceReleaseStateLabel(releaseState, locale)}</p>
      <button type="button" onClick={() => void onEvaluate()}>
        {resolveMessage('acceptanceEvaluateRelease', locale, 'ui')}
      </button>
    </section>
  )
}
