import type { CheckInRecord } from '../types/timeline'

export interface CheckInValidationResult {
  valid: boolean
  errors: string[]
}

export function validateCheckIn(record: Omit<CheckInRecord, 'checkInId'>): CheckInValidationResult {
  const errors: string[] = []
  if (record.progressPercent < 0 || record.progressPercent > 100) {
    errors.push('完成百分比必須介乎 0 至 100')
  }
  if (!record.mediaList.length) {
    errors.push('至少需要上載 1 份照片或影片')
  }
  if (!record.updatedAt || Number.isNaN(new Date(record.updatedAt).getTime())) {
    errors.push('必須提供有效時間戳')
  }
  return {
    valid: errors.length === 0,
    errors,
  }
}
