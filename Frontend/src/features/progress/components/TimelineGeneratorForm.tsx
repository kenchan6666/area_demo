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
  return (
    <section className="portal-card progress-generator-form">
      <h3>生成標準工程進度表</h3>
      <div className="generator-grid">
        <label>
          開工日期
          <input
            type="date"
            value={startDate}
            onChange={(event) => onStartDateChange(event.target.value)}
          />
        </label>
        <label>
          工期模式
          <select
            value={calendarMode}
            onChange={(event) => onCalendarModeChange(event.target.value as CalendarMode)}
          >
            <option value="fixed_45">固定 45 天</option>
            <option value="holiday_extend">假期順延</option>
          </select>
        </label>
      </div>
      <button type="button" className="budget-cta" onClick={onGenerate}>
        生成時間軸
      </button>
    </section>
  )
}
