import type { DelayEvent } from '../types/timeline'

export function submitDelayEvent(
  projectId: string,
  itemCode: string,
  reason: string,
  nowIsoDateTime: string,
): DelayEvent {
  return {
    delayEventId: `delay-${Date.now()}`,
    projectId,
    itemCode,
    reason,
    reportedAt: nowIsoDateTime,
    approvalStatus: 'pending',
    penaltyApplicable: false,
  }
}

export function approveDelayEvent(event: DelayEvent): DelayEvent {
  return {
    ...event,
    approvalStatus: 'approved',
    penaltyApplicable: false,
  }
}

export function rejectDelayEvent(event: DelayEvent): DelayEvent {
  return {
    ...event,
    approvalStatus: 'rejected',
    penaltyApplicable: true,
  }
}
