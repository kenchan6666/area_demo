import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GanttRows } from '../../../src/features/progress/components/GanttRows'
import type { DailyProgressCell, WorkItemTimeline } from '../../../src/features/progress/types/timeline'

describe('GanttRows', () => {
  it('renders fixed rows and N/A labels', () => {
    const items: WorkItemTimeline[] = [
      {
        itemCode: 'a',
        sequence: 1,
        nameZhHk: '放樣工程',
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
        nameZhHk: '廚櫃安裝',
        defaultDurationDays: 2,
        effectiveDurationDays: 0,
        applicability: 'not_applicable',
        status: 'completed',
        dependencies: [],
        conflictGroup: 'g2',
      },
    ]
    const dailyGrid: DailyProgressCell[] = [
      { itemCode: 'a', dayIndex: 1, date: '2026-06-01', marker: 'filled', isHoliday: false, isWorkingDay: true },
      { itemCode: 'b', dayIndex: 1, date: '2026-06-01', marker: 'blank', isHoliday: false, isWorkingDay: true },
    ]

    render(<GanttRows workItems={items} dailyGrid={dailyGrid} />)

    expect(screen.getByText('放樣工程')).toBeInTheDocument()
    expect(screen.getByText('廚櫃安裝')).toBeInTheDocument()
    expect(screen.getByText('不適用/N/A')).toBeInTheDocument()
  })
})
