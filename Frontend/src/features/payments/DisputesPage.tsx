import { useMemo } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import { DisputeTimeline } from './components/DisputeTimeline'
import { getWorkspace } from './state/paymentsStore'

export function DisputesPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const disputes = useMemo(() => getWorkspace().disputes, [])

  return (
    <section className="portal-card" data-testid="payments-disputes-page">
      <h3>{resolveMessage('paymentsDisputesTitle', locale, 'ui')}</h3>
      <p>{resolveMessage('paymentsDisputesIntro', locale, 'ui')}</p>
      <DisputeTimeline disputes={disputes} />
    </section>
  )
}
