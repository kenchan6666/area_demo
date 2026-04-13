import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import { resolveWorkItemName } from '../workItemI18n'
import type { DailyProgressCell as DailyProgressCellType, WorkItemTimeline } from '../types/timeline'
import type { NodeCompletionMap } from '../types/timelineNode'
import { DayProgressCell } from './DayProgressCell'

interface WorkItemRowProps {
  item: WorkItemTimeline
  cells: DailyProgressCellType[]
  nodeCompletionMap?: NodeCompletionMap
  onNodeClick?: (itemCode: string, date: string, rect: DOMRect) => void
}

export function WorkItemRow({ item, cells, nodeCompletionMap, onNodeClick }: WorkItemRowProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const notApplicable = item.applicability === 'not_applicable'

  return (
    <div className="gantt-row" role="row">
      <div className="sticky-work-item">
        <strong>{resolveWorkItemName(item.itemCode, locale)}</strong>
        <small>
          {notApplicable
            ? resolveMessage('progressWorkItemNA', locale, 'ui')
            : `${item.effectiveDurationDays} ${resolveMessage('progressWorkItemDays', locale, 'ui')}`}
        </small>
      </div>
      {cells.map((cell) => {
        const nodeKey = `${item.itemCode}-${cell.date}`
        const isCompleted = nodeCompletionMap ? (nodeCompletionMap[nodeKey] ?? false) : false
        return (
          <DayProgressCell
            key={`${item.itemCode}-${cell.dayIndex}`}
            marker={cell.marker}
            isHoliday={cell.isHoliday}
            itemCode={item.itemCode}
            date={cell.date}
            isCompleted={isCompleted}
            onNodeClick={onNodeClick}
          />
        )
      })}
    </div>
  )
}
