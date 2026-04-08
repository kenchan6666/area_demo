import type { LocaleSelectorOption, SupportedLocale } from '../types/domain'

export const DEFAULT_LOCALE: SupportedLocale = 'zh-HK'
const LEGAL_LOCKED_LOCALE: SupportedLocale = DEFAULT_LOCALE

const NON_LEGAL_ALLOWED_LOCALES = ['zh-HK', 'en', 'zh-CN'] as const satisfies ReadonlyArray<SupportedLocale>

const LOCALE_ALIASES: Record<string, SupportedLocale> = {
  'zh-hk': 'zh-HK',
  'zh_hk': 'zh-HK',
  'zh-cn': 'zh-CN',
  'zh_cn': 'zh-CN',
  en: 'en',
  'en-us': 'en',
  'en-gb': 'en',
}

export const LOCALE_LABELS: Record<SupportedLocale, LocaleSelectorOption['label']> = {
  'zh-HK': '繁',
  en: 'EN',
  'zh-CN': '简',
}

export type LocalizationDecisionInput = {
  requestedLocale?: SupportedLocale | string | null
  isLegalCopy: boolean
}

export type LocalizationFallbackSeverity = 'low' | 'medium' | 'high'
export type LocalizationTriageState = 'needs-review' | 'in-progress' | 'resolved'

export function getLocalizationFallbackMetadata(surface: string): {
  fallbackLocale: 'zh-HK'
  triageState: LocalizationTriageState
  triageOwner: string
  severity: LocalizationFallbackSeverity
  releaseBlocker: boolean
} {
  const normalizedSurface = surface.toLowerCase()
  const releaseBlocker = normalizedSurface.includes('legal') || normalizedSurface.includes('contract')

  return {
    fallbackLocale: 'zh-HK',
    triageState: 'needs-review',
    triageOwner: releaseBlocker ? 'product-compliance' : 'product-i18n',
    severity: releaseBlocker ? 'high' : 'medium',
    releaseBlocker,
  }
}

export function coerceSupportedLocale(locale?: string | null): SupportedLocale {
  if (!locale) {
    return DEFAULT_LOCALE
  }

  const trimmedLocale = locale.trim()
  if (!trimmedLocale) {
    return DEFAULT_LOCALE
  }

  const directMatch = NON_LEGAL_ALLOWED_LOCALES.find((candidate) => candidate === trimmedLocale)
  if (directMatch) {
    return directMatch
  }

  const normalizedLocale = trimmedLocale.replace(/_/g, '-').toLowerCase()
  return LOCALE_ALIASES[normalizedLocale] ?? DEFAULT_LOCALE
}

export function normalizeStoredLocale(locale?: string | null): SupportedLocale {
  return coerceSupportedLocale(locale)
}

export function resolveDisplayLocale(input: LocalizationDecisionInput): SupportedLocale {
  if (input.isLegalCopy) {
    return LEGAL_LOCKED_LOCALE
  }

  return coerceSupportedLocale(input.requestedLocale)
}

export function isLegalCopyLocaleValid(locale: SupportedLocale) {
  return locale === LEGAL_LOCKED_LOCALE
}

export function getSupportedLocales() {
  return [...NON_LEGAL_ALLOWED_LOCALES]
}

export function getLocaleOptions(): LocaleSelectorOption[] {
  return NON_LEGAL_ALLOWED_LOCALES.map((locale) => ({
    value: locale,
    label: LOCALE_LABELS[locale],
    isDefault: locale === DEFAULT_LOCALE,
  }))
}

export function getLocaleConfig() {
  return {
    defaultLocale: DEFAULT_LOCALE,
    legalCopyLocale: LEGAL_LOCKED_LOCALE,
    supportedLocales: getSupportedLocales(),
    selectorOptions: getLocaleOptions(),
  } as const
}
