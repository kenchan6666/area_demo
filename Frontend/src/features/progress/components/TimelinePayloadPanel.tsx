import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

interface TimelinePayloadPanelProps {
  payload: unknown
}

export function TimelinePayloadPanel({ payload }: TimelinePayloadPanelProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card payload-panel">
      <h3>{resolveMessage('progressTimelinePayloadTitle', locale, 'ui')}</h3>
      <pre>{JSON.stringify(payload, null, 2)}</pre>
    </section>
  )
}
