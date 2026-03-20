type TelemetryEvent = {
  eventName: string
  timestamp: number
  metadata?: Record<string, string | number | boolean>
}

export type ChatbotAvailabilityTelemetry = {
  status: 'healthy' | 'degraded' | 'unavailable'
  fallbackSupportRoute: string
  outageMessage?: string
}

const telemetryBuffer: TelemetryEvent[] = []
const initialLoadMarkers = new Map<string, number>()

export function startInitialLoadTrace(entryPoint: 'owner_dashboard' | 'contractor_dashboard') {
  initialLoadMarkers.set(entryPoint, performance.now())
}

export function endInitialLoadTrace(entryPoint: 'owner_dashboard' | 'contractor_dashboard') {
  const start = initialLoadMarkers.get(entryPoint)
  if (!start) {
    return null
  }

  const durationMs = performance.now() - start
  telemetryBuffer.push({
    eventName: 'initial_load_completed',
    timestamp: Date.now(),
    metadata: {
      entryPoint,
      durationMs: Math.round(durationMs),
    },
  })
  initialLoadMarkers.delete(entryPoint)
  return durationMs
}

export function recordUxSignal(eventName: string, metadata?: Record<string, string | number | boolean>) {
  telemetryBuffer.push({
    eventName,
    timestamp: Date.now(),
    metadata,
  })
}

export function recordChatbotAvailabilityState(input: ChatbotAvailabilityTelemetry) {
  telemetryBuffer.push({
    eventName: 'chatbot_availability_state',
    timestamp: Date.now(),
    metadata: {
      status: input.status,
      fallbackSupportRoute: input.fallbackSupportRoute,
      hasOutageMessage: Boolean(input.outageMessage),
    },
  })
}

export function getTelemetryBuffer() {
  return telemetryBuffer
}

export function getLatestTelemetryEvent(eventName: string) {
  return [...telemetryBuffer].reverse().find((event) => event.eventName === eventName) ?? null
}
