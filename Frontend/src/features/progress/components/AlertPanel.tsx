import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { AlertEvent } from '../types/timeline'

export function AlertPanel({ alerts }: { alerts: AlertEvent[] }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  function severityLabel(alertType: AlertEvent['alertType']): string {
    if (alertType === 'overdue_3_days') {
      return resolveMessage('progressAlertSevHigh', locale, 'ui')
    }
    return resolveMessage('progressAlertSevMid', locale, 'ui')
  }

  return (
    <section className="portal-card">
      <h3>{resolveMessage('progressAlertTitle', locale, 'ui')}</h3>
      <ul className="simple-list">
        {alerts.map((alert) => (
          <li key={alert.alertId}>
            {alert.alertType} · {resolveMessage('progressAlertSeverity', locale, 'ui')} {severityLabel(alert.alertType)} · {alert.triggeredAt}
          </li>
        ))}
        {!alerts.length ? <li>{resolveMessage('progressAlertNone', locale, 'ui')}</li> : null}
      </ul>
    </section>
  )
}
