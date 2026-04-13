import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

interface GanttHeaderProps {
  totalDays: number
}

export function GanttHeader({ totalDays }: GanttHeaderProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <div className="gantt-header" role="row">
      <div className="sticky-work-item">{resolveMessage('progressGanttWorkItem', locale, 'ui')}</div>
      {Array.from({ length: totalDays }).map((_, index) => (
        <div key={index + 1} className="gantt-day-header">
          {index + 1}
        </div>
      ))}
    </div>
  )
}
