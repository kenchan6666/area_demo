import { describe, expect, it } from 'vitest'

import {
  DEFAULT_LOCALE,
  coerceSupportedLocale,
  getLocaleOptions,
  getSupportedLocales,
  isLegalCopyLocaleValid,
  resolveDisplayLocale,
} from '../../../src/i18n/policy'

describe('i18n policy', () => {
  it('forces zh-HK for legal copy regardless of requested locale', () => {
    expect(resolveDisplayLocale({ requestedLocale: 'en', isLegalCopy: true })).toBe('zh-HK')
    expect(resolveDisplayLocale({ requestedLocale: 'zh-CN', isLegalCopy: true })).toBe('zh-HK')
  })

  it('allows configured locales for non-legal copy', () => {
    expect(resolveDisplayLocale({ requestedLocale: 'en', isLegalCopy: false })).toBe('en')
    expect(resolveDisplayLocale({ requestedLocale: 'zh-CN', isLegalCopy: false })).toBe('zh-CN')
    expect(resolveDisplayLocale({ requestedLocale: 'zh-HK', isLegalCopy: false })).toBe('zh-HK')
  })

  it('defaults to zh-HK and coerces unsupported locales', () => {
    expect(resolveDisplayLocale({ requestedLocale: null, isLegalCopy: false })).toBe(DEFAULT_LOCALE)
    expect(coerceSupportedLocale(undefined)).toBe(DEFAULT_LOCALE)
    expect(coerceSupportedLocale('fr-FR')).toBe(DEFAULT_LOCALE)
  })

  it('validates legal copy locale and supported locales list', () => {
    expect(isLegalCopyLocaleValid('zh-HK')).toBe(true)
    expect(isLegalCopyLocaleValid('en')).toBe(false)
    expect(getSupportedLocales()).toEqual(['zh-HK', 'en', 'zh-CN'])
  })

  it('normalizes locale aliases and exposes invariant selector labels', () => {
    expect(coerceSupportedLocale('zh-hk')).toBe('zh-HK')
    expect(coerceSupportedLocale('zh_HK')).toBe('zh-HK')
    expect(coerceSupportedLocale('zh-cn')).toBe('zh-CN')

    expect(getLocaleOptions()).toEqual([
      { value: 'zh-HK', label: '繁', isDefault: true },
      { value: 'en', label: 'EN', isDefault: false },
      { value: 'zh-CN', label: '简', isDefault: false },
    ])
  })
})
