import type { DailyProgressCell as DailyProgressCellType, WorkItemTimeline } from '../types/timeline'
import { DayProgressCell } from './DayProgressCell'

interface WorkItemRowProps {
  item: WorkItemTimeline
  cells: DailyProgressCellType[]
}

export function WorkItemRow({ item, cells }: WorkItemRowProps) {
  const notApplicable = item.applicability === 'not_applicable'

  return (
    <div className="gantt-row" role="row">
      <div className="sticky-work-item">
        <strong>{item.nameZhHk}</strong>
        <small>{notApplicable ? '不適用/N/A' : `${item.effectiveDurationDays} 天`}</small>
      </div>
      {cells.map((cell) => (
        <DayProgressCell key={`${item.itemCode}-${cell.dayIndex}`} marker={cell.marker} isHoliday={cell.isHoliday} />
      ))}
    </div>
  )
}
