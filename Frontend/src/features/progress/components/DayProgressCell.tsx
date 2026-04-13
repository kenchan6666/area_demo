import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { DailyProgressCell } from '../types/timeline'

interface DayProgressCellProps extends Pick<DailyProgressCell, 'marker' | 'isHoliday'> {
  itemCode?: string
  date?: string
  isCompleted?: boolean
  onNodeClick?: (itemCode: string, date: string, rect: DOMRect) => void
}

export function DayProgressCell({
  marker,
  isHoliday,
  itemCode,
  date,
  isCompleted,
  onNodeClick,
}: DayProgressCellProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const isClickable = marker === 'filled' && !!itemCode && !!date && !!onNodeClick

  let nodeClass = ''
  if (marker === 'filled') {
    nodeClass = isCompleted ? 'node-completed' : 'node-pending'
  }

  const ariaLabel =
    marker === 'filled'
      ? isCompleted
        ? resolveMessage('progressCellCompleted', locale, 'ui')
        : resolveMessage('progressCellPending', locale, 'ui')
      : resolveMessage('progressCellNonWorkDay', locale, 'ui')

  return (
    <span
      className={`day-progress-cell ${isHoliday ? 'is-holiday' : ''} ${nodeClass}`}
      aria-label={ariaLabel}
      data-clickable={isClickable ? 'true' : undefined}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={
        isClickable
          ? (e) => {
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
              onNodeClick(itemCode, date, rect)
            }
          : undefined
      }
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                onNodeClick(itemCode, date, rect)
              }
            }
          : undefined
      }
    >
      {marker === 'filled' ? '■' : ''}
    </span>
  )
}
