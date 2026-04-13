import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { CheckInRecord } from '../types/timeline'

export function CheckInHistoryPanel({ checkIns }: { checkIns: CheckInRecord[] }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card">
      <h3>{resolveMessage('progressCheckInHistoryTitle', locale, 'ui')}</h3>
      <ul className="simple-list">
        {checkIns.map((checkIn) => (
          <li key={checkIn.checkInId}>
            {checkIn.itemCode} · {checkIn.progressPercent}% · {checkIn.updatedAt}
          </li>
        ))}
        {!checkIns.length ? <li>{resolveMessage('progressCheckInHistoryEmpty', locale, 'ui')}</li> : null}
      </ul>
    </section>
  )
}
