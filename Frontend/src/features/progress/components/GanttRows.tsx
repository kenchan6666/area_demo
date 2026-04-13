import type { DailyProgressCell, WorkItemTimeline } from '../types/timeline'
import type { NodeCompletionMap } from '../types/timelineNode'
import { WorkItemRow } from './WorkItemRow'

interface GanttRowsProps {
  workItems: WorkItemTimeline[]
  dailyGrid: DailyProgressCell[]
  nodeCompletionMap?: NodeCompletionMap
  onNodeClick?: (itemCode: string, date: string, rect: DOMRect) => void
}

export function GanttRows({ workItems, dailyGrid, nodeCompletionMap, onNodeClick }: GanttRowsProps) {
  return (
    <div className="gantt-body">
      {workItems.map((item) => {
        const rowCells = dailyGrid
          .filter((cell) => cell.itemCode === item.itemCode)
          .sort((a, b) => a.dayIndex - b.dayIndex)

        return (
          <WorkItemRow
            key={item.itemCode}
            item={item}
            cells={rowCells}
            nodeCompletionMap={nodeCompletionMap}
            onNodeClick={onNodeClick}
          />
        )
      })}
    </div>
  )
}
