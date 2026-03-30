import { describe, expect, it } from 'vitest'

import { resolveMessage } from '../../../src/i18n/messages'
import { DEFAULT_LOCALE, resolveDisplayLocale } from '../../../src/i18n/policy'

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
})
