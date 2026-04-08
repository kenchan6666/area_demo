import type { SupportedLocale } from '../types/domain'
import { getLocalizationFallbackMetadata } from './policy'

export type LocalizationDefectStatus = 'open' | 'resolved'

export type LocalizationFallbackEvent = {
  defectId: string
  key: string
  requestedLocale: SupportedLocale
  fallbackLocale: 'zh-HK'
  surface: string
  occurredAt: string
  status: LocalizationDefectStatus
  triageState: 'needs-review' | 'in-progress' | 'resolved'
  triageOwner: string
  severity: 'low' | 'medium' | 'high'
  releaseBlocker: boolean
}

const fallbackEvents: LocalizationFallbackEvent[] = []

export function recordLocalizationFallback(input: {
  key: string
  requestedLocale: SupportedLocale
  surface: string
  occurredAt?: string
}) {
  const metadata = getLocalizationFallbackMetadata(input.surface)
  const event: LocalizationFallbackEvent = {
    defectId: `l10n-${input.key}-${fallbackEvents.length + 1}`,
    key: input.key,
    requestedLocale: input.requestedLocale,
    fallbackLocale: metadata.fallbackLocale,
    surface: input.surface,
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    status: 'open',
    triageState: metadata.triageState,
    triageOwner: metadata.triageOwner,
    severity: metadata.severity,
    releaseBlocker: metadata.releaseBlocker,
  }

  fallbackEvents.push(event)
  return event
}

export function listLocalizationFallbackEvents() {
  return fallbackEvents.map((event) => ({ ...event }))
}

export function clearLocalizationFallbackEvents() {
  fallbackEvents.length = 0
}
