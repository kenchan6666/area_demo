import { describe, expect, it } from 'vitest'

import { getMessageCatalogCoverage, resolveMessage } from '../../../src/i18n/messages'
import { DEFAULT_LOCALE, getLocaleOptions, resolveDisplayLocale } from '../../../src/i18n/policy'

describe('localization contract', () => {
  it('defaults to zh-HK for first-time sessions', () => {
    expect(resolveDisplayLocale({ requestedLocale: null, isLegalCopy: false })).toBe(DEFAULT_LOCALE)
  })

  it('applies locale overrides across shell labels for non-legal copy', () => {
    expect(resolveMessage('topNavHome', 'en', 'ui')).toBe('Home')
    expect(resolveMessage('sideNavBudget', 'en', 'ui')).toBe('Budget & Quotation')
    expect(resolveMessage('footerPrivacy', 'en', 'ui')).toBe('Privacy Policy PDPO')
  })

  it('keeps legal copy locked to zh-HK regardless of override', () => {
    expect(resolveMessage('sessionExpiredTitle', 'en', 'legal')).toBe('閒置逾時，請重新驗證以繼續受保護操作。')
    expect(resolveMessage('accessDeniedTitle', 'zh-CN', 'legal')).toBe('存取被拒，請按照角色及資料範圍權限操作。')
  })

  it('uses invariant selector labels and reports complete base catalog coverage', () => {
    expect(getLocaleOptions()).toEqual([
      { value: 'zh-HK', label: '繁', isDefault: true },
      { value: 'en', label: 'EN', isDefault: false },
      { value: 'zh-CN', label: '简', isDefault: false },
    ])

    expect(resolveMessage('topNavSupport', 'zh-CN', 'ui')).toBe('客服中心')
    expect(resolveMessage('contractManagementTitle', 'en', 'ui')).toBe('Contract Management')

    expect(getMessageCatalogCoverage()).toMatchObject({
      requiredLocales: ['zh-HK', 'en', 'zh-CN'],
      ui: { missingKeys: [] },
      legal: { missingKeys: [] },
    })
  })
})
