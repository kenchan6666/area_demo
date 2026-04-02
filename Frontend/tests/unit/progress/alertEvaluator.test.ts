import { describe, expect, it } from 'vitest'

import { evaluateAlerts } from '../../../src/features/progress/services/alertEvaluator'
import { generateTimeline } from '../../../src/features/progress/services/mockTimelineGenerator'
import { DEFAULT_TIMELINE_REQUEST } from '../../../src/features/progress/services/mockFixtures'

describe('alertEvaluator', () => {
  it('emits overdue and no-checkin alerts when conditions match', () => {
    const timeline = generateTimeline(DEFAULT_TIMELINE_REQUEST)
    const alerts = evaluateAlerts({
      projectId: 'proj-hk-001',
      timeline,
      checkIns: [],
      nowIsoDate: '2026-08-01',
    })

    expect(alerts.find((alert) => alert.alertType === 'overdue_3_days')).toBeTruthy()
    expect(alerts.find((alert) => alert.alertType === 'no_checkin_3_days')).toBeTruthy()
  })
})
