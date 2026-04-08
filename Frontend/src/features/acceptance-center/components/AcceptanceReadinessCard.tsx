import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

type Props = {
  checklistCompletionPercent: number
  openDefectCount: number
  unresolvedMajorDefectCount: number
  acceptanceReadiness: boolean
}

export function AcceptanceReadinessCard(props: Props) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card" data-testid="acceptance-readiness-card">
      <h3>{resolveMessage('acceptanceReadinessTitle', locale, 'ui')}</h3>
      <p>{resolveMessage('acceptanceChecklistCompletion', locale, 'ui')}: {props.checklistCompletionPercent}%</p>
      <p>{resolveMessage('acceptanceOpenDefects', locale, 'ui')}: {props.openDefectCount}</p>
      <p>{resolveMessage('acceptanceUnresolvedMajorDefects', locale, 'ui')}: {props.unresolvedMajorDefectCount}</p>
      <strong>{props.acceptanceReadiness ? resolveMessage('acceptanceReadyForDecision', locale, 'ui') : resolveMessage('acceptanceNotReady', locale, 'ui')}</strong>
    </section>
  )
}
