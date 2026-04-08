import { beforeEach, describe, expect, it } from 'vitest'

import { clearLocalizationFallbackEvents, listLocalizationFallbackEvents, recordLocalizationFallback } from '../../../src/i18n/defects'
import { getLocaleConfig } from '../../../src/i18n/policy'

describe('localization fallback defect signal', () => {
  beforeEach(() => {
    clearLocalizationFallbackEvents()
  })

  it('records zh-HK fallback events with triage metadata for release follow-up', () => {
    const event = recordLocalizationFallback({
      key: 'missing.owner.workflow.copy',
      requestedLocale: 'en',
      surface: 'owner-dashboard',
    })

    expect(event).toMatchObject({
      key: 'missing.owner.workflow.copy',
      requestedLocale: 'en',
      fallbackLocale: getLocaleConfig().defaultLocale,
      surface: 'owner-dashboard',
      status: 'open',
      triageState: 'needs-review',
      triageOwner: 'product-i18n',
      severity: 'medium',
      releaseBlocker: false,
    })

    expect(listLocalizationFallbackEvents()).toHaveLength(1)
  })
})
