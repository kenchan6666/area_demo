import { describe, expect, it } from 'vitest'

import {
  assertFeatureCatalogReleaseReady,
  getReleaseReadinessReport,
  getTranslationReviewStatus,
  listFeatureCatalogEntries,
  resolveFeatureCatalogMessage,
} from '../../../src/i18n/featureCatalog'
import { getMessageCatalogCoverage } from '../../../src/i18n/messages'

describe('message coverage regression', () => {
  it('requires zh-HK, en, and zh-CN translations for base catalogs', () => {
    expect(getMessageCatalogCoverage()).toMatchObject({
      requiredLocales: ['zh-HK', 'en', 'zh-CN'],
      ui: { missingKeys: [] },
      legal: { missingKeys: [] },
    })
  })

  it('keeps feature catalog entries populated across all supported locales', () => {
    const entries = listFeatureCatalogEntries()

    expect(entries.length).toBeGreaterThan(0)

    for (const entry of entries) {
      expect(entry.translations['zh-HK']).toBeTruthy()
      expect(entry.translations.en).toBeTruthy()
      expect(entry.translations['zh-CN']).toBeTruthy()
    }

    expect(resolveFeatureCatalogMessage('profileCenterTitle', 'en')).toBe('Profile Center')
    expect(resolveFeatureCatalogMessage('supportCenterTitle', 'zh-CN')).toBe('客服中心')
  })

  it('enforces release readiness for non-legal catalog entries', () => {
    expect(getReleaseReadinessReport('009-all-pages-i18n')).toMatchObject({
      releaseReady: true,
      incompleteKeys: [],
      unapprovedKeys: [],
      blockingKeys: [],
      status: 'pass',
    })
    expect(() => assertFeatureCatalogReleaseReady('009-all-pages-i18n')).not.toThrow()
  })

  it('surfaces review status for release readiness checks', () => {
    expect(getTranslationReviewStatus()).toMatchObject({
      reviewedKeys: expect.any(Number),
      pendingKeys: 0,
      blockingKeys: [],
      status: 'pass',
    })
  })
})
