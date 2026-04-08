import type { AcceptanceEventRecord } from '../types/acceptanceCenter.types'

const acceptanceEvents: AcceptanceEventRecord[] = []

export function appendAcceptanceEvent(event: Omit<AcceptanceEventRecord, 'eventId'>): AcceptanceEventRecord {
  const next: AcceptanceEventRecord = {
    ...event,
    eventId: `evt-${acceptanceEvents.length + 1}`,
  }
  acceptanceEvents.push(next)
  return next
}

export function listAcceptanceEvents(acceptanceCaseId: string): AcceptanceEventRecord[] {
  return acceptanceEvents.filter((item) => item.acceptanceCaseId === acceptanceCaseId)
}

export function resetAcceptanceEvents() {
  acceptanceEvents.length = 0
}
