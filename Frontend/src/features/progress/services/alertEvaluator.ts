import { dateDiffInDays } from '../utils/dateFormatters'
import type { AlertEvent, CheckInRecord, TimelineGenerationResponse } from '../types/timeline'

interface AlertEvaluationInput {
  projectId: string
  timeline: TimelineGenerationResponse
  checkIns: CheckInRecord[]
  nowIsoDate: string
}

export function evaluateAlerts(input: AlertEvaluationInput): AlertEvent[] {
  const alerts: AlertEvent[] = []
  const latestDate = input.timeline.dailyGrid
    .map((cell) => cell.date)
    .sort()
    .at(-1)

  if (latestDate && dateDiffInDays(latestDate, input.nowIsoDate) >= 3) {
    alerts.push({
      alertId: `alt-overdue-${input.nowIsoDate}`,
      projectId: input.projectId,
      itemCode: 'handover',
      alertType: 'overdue_3_days',
      triggeredAt: `${input.nowIsoDate}T09:00:00+08:00`,
      recipients: ['owner', 'contractor'],
      resolved: false,
    })
  }

  const latestCheckIn = input.checkIns
    .map((checkIn) => checkIn.updatedAt.slice(0, 10))
    .sort()
    .at(-1)

  if (!latestCheckIn || dateDiffInDays(latestCheckIn, input.nowIsoDate) >= 3) {
    alerts.push({
      alertId: `alt-no-checkin-${input.nowIsoDate}`,
      projectId: input.projectId,
      itemCode: 'general',
      alertType: 'no_checkin_3_days',
      triggeredAt: `${input.nowIsoDate}T09:00:00+08:00`,
      recipients: ['owner', 'contractor'],
      resolved: false,
    })
  }

  return alerts
}
