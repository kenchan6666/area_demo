import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { CalendarMode } from '../types/calendarMode'

interface TimelineGeneratorFormProps {
  startDate: string
  calendarMode: CalendarMode
  onStartDateChange: (value: string) => void
  onCalendarModeChange: (mode: CalendarMode) => void
  onGenerate: () => void
}

export function TimelineGeneratorForm({
  startDate,
  calendarMode,
  onStartDateChange,
  onCalendarModeChange,
  onGenerate,
}: TimelineGeneratorFormProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card progress-generator-form">
      <h3>{resolveMessage('progressTimelineGenTitle', locale, 'ui')}</h3>
      <div className="generator-grid">
        <label>
          {resolveMessage('progressTimelineGenStart', locale, 'ui')}
          <input
            type="date"
            value={startDate}
            onChange={(event) => onStartDateChange(event.target.value)}
          />
        </label>
        <label>
          {resolveMessage('progressTimelineGenMode', locale, 'ui')}
          <select
            value={calendarMode}
            onChange={(event) => onCalendarModeChange(event.target.value as CalendarMode)}
          >
            <option value="fixed_45">{resolveMessage('progressTimelineGenFixed', locale, 'ui')}</option>
            <option value="holiday_extend">{resolveMessage('progressTimelineGenExtend', locale, 'ui')}</option>
          </select>
        </label>
      </div>
      <button type="button" className="budget-cta" onClick={onGenerate}>
        {resolveMessage('progressTimelineGenBtn', locale, 'ui')}
      </button>
    </section>
  )
}
