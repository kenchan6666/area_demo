import type { AlertEvent } from '../types/timeline'

function severityLabel(alertType: AlertEvent['alertType']): string {
  if (alertType === 'overdue_3_days') {
    return '高'
  }
  return '中'
}

export function AlertPanel({ alerts }: { alerts: AlertEvent[] }) {
  return (
    <section className="portal-card">
      <h3>停滯預警</h3>
      <ul className="simple-list">
        {alerts.map((alert) => (
          <li key={alert.alertId}>
            {alert.alertType} · 嚴重度 {severityLabel(alert.alertType)} · {alert.triggeredAt}
          </li>
        ))}
        {!alerts.length ? <li>目前未觸發預警</li> : null}
      </ul>
    </section>
  )
}
