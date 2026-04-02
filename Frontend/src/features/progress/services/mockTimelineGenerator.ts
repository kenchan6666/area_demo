import { WORK_ITEM_TEMPLATE } from '../constants/workItems'
import { addDays } from '../utils/dateFormatters'
import type { TimelineGenerationRequest, TimelineGenerationResponse, WorkItemTimeline } from '../types/timeline'
import { buildDateGrid, generateDailyGrid } from './gridGenerator'

export function generateTimeline(request: TimelineGenerationRequest): TimelineGenerationResponse {
  const dateGrid = buildDateGrid(request.startDate, request.calendarMode, request.holidays)
  const optionalSet = new Set(request.optionalItems)
  const itemByCode = new Map<string, WorkItemTimeline>()

  WORK_ITEM_TEMPLATE.forEach((template) => {
    const applicable = template.optional ? optionalSet.has(template.itemCode) : true
    const status = applicable ? 'not_started' : 'completed'
    itemByCode.set(template.itemCode, {
      itemCode: template.itemCode,
      sequence: template.sequence,
      nameZhHk: template.nameZhHk,
      defaultDurationDays: template.defaultDurationDays,
      effectiveDurationDays: applicable ? template.defaultDurationDays : 0,
      applicability: applicable ? 'applicable' : 'not_applicable',
      status,
      dependencies: template.dependencies,
      conflictGroup: template.conflictGroup,
    })
  })

  WORK_ITEM_TEMPLATE.forEach((template) => {
    const current = itemByCode.get(template.itemCode)
    if (!current || current.applicability === 'not_applicable') {
      return
    }

    const dependencyEnd = template.dependencies
      .map((dependency) => itemByCode.get(dependency)?.endDate)
      .filter((date): date is string => Boolean(date))
      .sort()
      .at(-1)

    const startDate = dependencyEnd ? addDays(dependencyEnd, 1) : request.startDate
    const endDate = addDays(startDate, Math.max(current.effectiveDurationDays - 1, 0))
    current.startDate = startDate
    current.endDate = endDate
  })

  const workItems = Array.from(itemByCode.values()).sort((a, b) => a.sequence - b.sequence)
  const dailyGrid = generateDailyGrid(workItems, dateGrid, request.holidays)

  return {
    chartTitle: '香港家居裝修工程進度表 (Hong Kong Home Renovation Progress Chart) - 平台標準版',
    totalCalendarDays: dateGrid.length,
    workItems,
    dailyGrid,
  }
}
