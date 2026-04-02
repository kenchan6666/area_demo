import { describe, expect, it } from 'vitest'

import { evaluateScheduleCompliance } from '../../../src/features/progress/services/scheduleRules'
import type { WorkItemTimeline } from '../../../src/features/progress/types/timeline'

const baseline: WorkItemTimeline[] = [
  {
    itemCode: 'a',
    sequence: 1,
    nameZhHk: 'A',
    defaultDurationDays: 2,
    effectiveDurationDays: 2,
    startDate: '2026-06-01',
    endDate: '2026-06-02',
    applicability: 'applicable',
    status: 'not_started',
    dependencies: [],
    conflictGroup: 'g1',
  },
  {
    itemCode: 'b',
    sequence: 2,
    nameZhHk: 'B',
    defaultDurationDays: 2,
    effectiveDurationDays: 2,
    startDate: '2026-06-03',
    endDate: '2026-06-04',
    applicability: 'applicable',
    status: 'not_started',
    dependencies: ['a'],
    conflictGroup: 'g2',
  },
]

describe('scheduleRules', () => {
  it('passes valid dependency and conflict rules', () => {
    expect(evaluateScheduleCompliance(baseline)).toEqual({ dependencyOk: true, conflictOk: true })
  })

  it('detects same-group overlap', () => {
    const violated = baseline.map((item) => ({ ...item }))
    violated[1].dependencies = []
    violated[1].startDate = '2026-06-02'
    violated[1].endDate = '2026-06-03'
    violated[1].conflictGroup = 'g1'
    expect(evaluateScheduleCompliance(violated).conflictOk).toBe(false)
  })
})
