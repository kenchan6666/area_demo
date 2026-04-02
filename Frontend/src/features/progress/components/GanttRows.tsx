import type { DailyProgressCell, WorkItemTimeline } from '../types/timeline'
import { WorkItemRow } from './WorkItemRow'

interface GanttRowsProps {
  workItems: WorkItemTimeline[]
  dailyGrid: DailyProgressCell[]
}

export function GanttRows({ workItems, dailyGrid }: GanttRowsProps) {
  return (
    <div className="gantt-body">
      {workItems.map((item) => {
        const rowCells = dailyGrid
          .filter((cell) => cell.itemCode === item.itemCode)
          .sort((a, b) => a.dayIndex - b.dayIndex)
        return <WorkItemRow key={item.itemCode} item={item} cells={rowCells} />
      })}
    </div>
  )
}
