import { TOTAL_CALENDAR_DAYS } from '../constants/workItems'
import { addDays } from '../utils/dateFormatters'
import type { DailyProgressCell, WorkItemTimeline } from '../types/timeline'
import type { CalendarMode } from '../types/calendarMode'

export function buildDateGrid(startDate: string, calendarMode: CalendarMode, holidays: string[]): string[] {
  const grid: string[] = []
  const holidaySet = new Set(holidays)
  let cursor = 0
  while (grid.length < TOTAL_CALENDAR_DAYS) {
    const date = addDays(startDate, cursor)
    const dayOfWeek = new Date(`${date}T00:00:00`).getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
    const isHoliday = holidaySet.has(date) || (calendarMode === 'holiday_extend' && isWeekend)
    if (calendarMode === 'holiday_extend' && isHoliday) {
      cursor += 1
      continue
    }
    grid.push(date)
    cursor += 1
  }
  return grid
}

export function generateDailyGrid(items: WorkItemTimeline[], dateGrid: string[], holidays: string[]): DailyProgressCell[] {
  const holidaySet = new Set(holidays)
  const output: DailyProgressCell[] = []

  items.forEach((item) => {
    dateGrid.forEach((date, index) => {
      const dayIndex = index + 1
      const isHoliday = holidaySet.has(date)
      const inRange = Boolean(
        item.startDate && item.endDate && item.startDate <= date && item.endDate >= date && item.applicability === 'applicable',
      )
      output.push({
        itemCode: item.itemCode,
        dayIndex,
        date,
        marker: inRange ? 'filled' : 'blank',
        isHoliday,
        isWorkingDay: !isHoliday,
      })
    })
  })

  return output
}
