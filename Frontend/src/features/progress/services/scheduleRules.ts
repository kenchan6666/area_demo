import type { WorkItemTimeline } from '../types/timeline'

export function hasDependencyViolation(items: WorkItemTimeline[]): boolean {
  const timelineByCode = new Map(items.map((item) => [item.itemCode, item]))
  return items.some((item) => {
    if (item.applicability === 'not_applicable') {
      return false
    }
    const startDate = item.startDate
    if (!startDate) {
      return true
    }
    return item.dependencies.some((dependencyCode) => {
      const dep = timelineByCode.get(dependencyCode)
      if (!dep || dep.applicability === 'not_applicable') {
        return false
      }
      if (!dep.endDate) {
        return true
      }
      return dep.endDate > startDate
    })
  })
}

function isDateRangeOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd
}

export function hasConflictOverlap(items: WorkItemTimeline[]): boolean {
  const applicable = items.filter((item) => item.applicability === 'applicable')
  for (let index = 0; index < applicable.length; index += 1) {
    const current = applicable[index]
    for (let compareIndex = index + 1; compareIndex < applicable.length; compareIndex += 1) {
      const target = applicable[compareIndex]
      if (current.conflictGroup !== target.conflictGroup) {
        continue
      }
      if (!current.startDate || !current.endDate || !target.startDate || !target.endDate) {
        continue
      }
      if (isDateRangeOverlap(current.startDate, current.endDate, target.startDate, target.endDate)) {
        return true
      }
    }
  }
  return false
}

export function evaluateScheduleCompliance(items: WorkItemTimeline[]): {
  dependencyOk: boolean
  conflictOk: boolean
} {
  return {
    dependencyOk: !hasDependencyViolation(items),
    conflictOk: !hasConflictOverlap(items),
  }
}
