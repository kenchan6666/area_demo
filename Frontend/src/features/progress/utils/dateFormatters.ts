const hkFormatter = new Intl.DateTimeFormat('zh-HK', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Hong_Kong',
})

function parseIsoDateToUtc(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

export function addDays(isoDate: string, days: number): string {
  const date = parseIsoDateToUtc(isoDate)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function formatIsoDateForDisplay(isoDate: string): string {
  return hkFormatter.format(parseIsoDateToUtc(isoDate))
}

export function dateDiffInDays(startIso: string, endIso: string): number {
  const start = parseIsoDateToUtc(startIso).getTime()
  const end = parseIsoDateToUtc(endIso).getTime()
  return Math.round((end - start) / (24 * 60 * 60 * 1000))
}
