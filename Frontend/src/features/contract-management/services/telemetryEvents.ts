export type TelemetryEventName =
  | 'draft_complete'
  | 'risk_scan_complete'
  | 'evidence_bundle_generated'
  | 'reminder_actioned'
  | 'payment_risk_acknowledged'
  | 'contract_signed'

export type TelemetryEvent = {
  eventName: TelemetryEventName
  occurredAt: string
  properties: Record<string, string | number | boolean>
}

const telemetryQueue: TelemetryEvent[] = []

export function emitTelemetry(eventName: TelemetryEventName, properties: TelemetryEvent['properties'] = {}) {
  const event: TelemetryEvent = {
    eventName,
    occurredAt: new Date().toISOString(),
    properties,
  }
  telemetryQueue.push(event)
  return event
}

export function getTelemetryQueue(): readonly TelemetryEvent[] {
  return telemetryQueue
}

export function flushTelemetryQueue() {
  telemetryQueue.length = 0
}
