import type { DailyProgressCell } from '../types/timeline'

export function DayProgressCell({ marker, isHoliday }: Pick<DailyProgressCell, 'marker' | 'isHoliday'>) {
  return (
    <span className={`day-progress-cell ${isHoliday ? 'is-holiday' : ''}`} aria-label={marker === 'filled' ? '施工日' : '非施工日'}>
      {marker === 'filled' ? '■' : ''}
    </span>
  )
}
