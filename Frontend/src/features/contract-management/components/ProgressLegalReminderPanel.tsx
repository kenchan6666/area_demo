import type { ProgressReminderRecord } from '../types'
import { riskColor, riskLabel } from '../services/riskMapping'

const TRIGGER_TYPE_LABEL: Record<ProgressReminderRecord['triggerType'], string> = {
  delay: '延誤提醒',
  payment_ratio: '付款比例提醒',
  quality: '質量提醒',
  abandonment: '棄工提醒',
  structure: '結構法規提醒',
}

type ProgressLegalReminderPanelProps = {
  reminders: ProgressReminderRecord[]
  delayThresholdDays: number
  onReminderAction: (reminderId: string) => void
}

export function ProgressLegalReminderPanel({
  reminders,
  delayThresholdDays,
  onReminderAction,
}: ProgressLegalReminderPanelProps) {
  const active = reminders.filter((r) =>
    r.triggerType === 'delay' ? r.customThresholdDays ?? r.thresholdDays <= delayThresholdDays : true,
  )

  if (!active.length) {
    return <section className="cm-card"><p className="cm-status">暫無待處理法律或進度提醒。</p></section>
  }

  return (
    <section className="cm-card" data-testid="progress-legal-reminder-panel" aria-label="進度與法律提醒區">
      <h3>進度及法律提醒</h3>
      <ul className="cm-list">
        {active.map((reminder) => (
          <li key={reminder.reminderId}>
            <strong style={{ color: riskColor(reminder.severity) }}>
              [{riskLabel(reminder.severity)}] {TRIGGER_TYPE_LABEL[reminder.triggerType]}
            </strong>
            : {reminder.message}
            <div className="cm-actions">
              <button type="button" onClick={() => onReminderAction(reminder.reminderId)}>
                已跟進
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
