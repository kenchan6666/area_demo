export type CalendarMode = 'fixed_45' | 'holiday_extend'

export const CALENDAR_MODES: CalendarMode[] = ['fixed_45', 'holiday_extend']

export function isCalendarMode(input: string): input is CalendarMode {
  return CALENDAR_MODES.includes(input as CalendarMode)
}

export function assertCalendarMode(input: string): CalendarMode {
  if (!isCalendarMode(input)) {
    throw new Error(`Unsupported calendar mode: ${input}`)
  }
  return input
}
