import type { SupportedLocale } from '../types/domain'

export const DEFAULT_LOCALE: SupportedLocale = 'zh-HK'
const LEGAL_LOCKED_LOCALE: SupportedLocale = DEFAULT_LOCALE

const NON_LEGAL_ALLOWED_LOCALES: SupportedLocale[] = ['zh-HK', 'en', 'zh-CN']

export type LocalizationDecisionInput = {
  requestedLocale?: SupportedLocale | null
  isLegalCopy: boolean
}

export function coerceSupportedLocale(locale?: string | null): SupportedLocale {
  if (!locale) {
    return DEFAULT_LOCALE
  }

  if (NON_LEGAL_ALLOWED_LOCALES.includes(locale as SupportedLocale)) {
    return locale as SupportedLocale
  }

  return DEFAULT_LOCALE
}

export function resolveDisplayLocale(input: LocalizationDecisionInput): SupportedLocale {
  if (input.isLegalCopy) {
    return LEGAL_LOCKED_LOCALE
  }

  const requestedLocale = coerceSupportedLocale(input.requestedLocale)

  if (NON_LEGAL_ALLOWED_LOCALES.includes(requestedLocale)) {
    return requestedLocale
  }

  return DEFAULT_LOCALE
}

export function isLegalCopyLocaleValid(locale: SupportedLocale) {
  return locale === LEGAL_LOCKED_LOCALE
}

export function getSupportedLocales() {
  return [...NON_LEGAL_ALLOWED_LOCALES]
}
