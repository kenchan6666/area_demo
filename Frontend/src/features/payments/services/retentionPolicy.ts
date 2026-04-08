import { RETENTION_YEARS } from '../constants'

const DAY_MS = 24 * 60 * 60 * 1000

export function buildRetentionUntil(baseIso: string): string {
  const base = new Date(baseIso).getTime()
  const retentionMs = RETENTION_YEARS * 365.25 * DAY_MS
  return new Date(base + retentionMs).toISOString()
}

export function applyRetention<T extends { retentionUntil: string }>(
  record: T,
  baseIso: string,
): T {
  return {
    ...record,
    retentionUntil: buildRetentionUntil(baseIso),
  }
}
