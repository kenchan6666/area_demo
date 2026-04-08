import type { SupportedLocale } from '../types/domain'
import { DEFAULT_LOCALE, coerceSupportedLocale } from './policy'

export type FeatureCatalogDomain =
  | 'shell'
  | 'dashboard'
  | 'area-calculation'
  | 'budget'
  | 'progress'
  | 'contracts'
  | 'acceptance'
  | 'payments'
  | 'evidence'
  | 'profile'
  | 'support'
  | 'shared-component'

export type TranslationReviewStatus = 'draft' | 'reviewed' | 'approved'

export type FeatureCatalogEntry = {
  key: string
  domain: FeatureCatalogDomain
  translations: Record<SupportedLocale, string>
  reviewStatus: TranslationReviewStatus
  reviewedBy: string | null
  reviewedAt: string | null
}

const featureCatalog: readonly FeatureCatalogEntry[] = [
  {
    key: 'profileCenterTitle',
    domain: 'profile',
    translations: {
      'zh-HK': '個人中心',
      en: 'Profile Center',
      'zh-CN': '个人中心',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'profileSettingsSection',
    domain: 'profile',
    translations: {
      'zh-HK': '帳戶設定',
      en: 'Account Settings',
      'zh-CN': '账户设置',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'supportCenterTitle',
    domain: 'support',
    translations: {
      'zh-HK': '客服中心',
      en: 'Support Center',
      'zh-CN': '客服中心',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'loadingWorkspace',
    domain: 'shared-component',
    translations: {
      'zh-HK': '正在載入工作區…',
      en: 'Loading workspace…',
      'zh-CN': '正在加载工作区…',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetCardTitle',
    domain: 'budget',
    translations: {
      'zh-HK': '預算保障',
      en: 'Budget Protection',
      'zh-CN': '预算保障',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetVarianceSummary',
    domain: 'budget',
    translations: {
      'zh-HK': '目前偏差：較基準高出 {variance}%。',
      en: 'Current variance: {variance}% against reference baseline.',
      'zh-CN': '当前偏差：较基准高出 {variance}%。',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetLockedPending',
    domain: 'budget',
    translations: {
      'zh-HK': '預算已鎖定，等待業主確認。',
      en: 'Budget locked pending homeowner confirmation.',
      'zh-CN': '预算已锁定，等待业主确认。',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetEditableState',
    domain: 'budget',
    translations: {
      'zh-HK': '預算目前可編輯。',
      en: 'Budget currently editable.',
      'zh-CN': '预算目前可编辑。',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetStatusLocked',
    domain: 'budget',
    translations: {
      'zh-HK': '已鎖定',
      en: 'Locked',
      'zh-CN': '已锁定',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetStatusEditable',
    domain: 'budget',
    translations: {
      'zh-HK': '可編輯',
      en: 'Editable',
      'zh-CN': '可编辑',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetEditAction',
    domain: 'budget',
    translations: {
      'zh-HK': '編輯預算',
      en: 'Edit Budget',
      'zh-CN': '编辑预算',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetSignContractAction',
    domain: 'budget',
    translations: {
      'zh-HK': '簽署合同',
      en: 'Sign Contract',
      'zh-CN': '签署合同',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'budgetLockedNote',
    domain: 'budget',
    translations: {
      'zh-HK': '預算已鎖定，如需更改請先解鎖。',
      en: 'Budget is locked. Unlock is required.',
      'zh-CN': '预算已锁定，如需更改请先解锁。',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'progressCardTitle',
    domain: 'progress',
    translations: {
      'zh-HK': '工程進度快照',
      en: 'Gantt Progress Snapshot',
      'zh-CN': '工程进度快照',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'progressDelaySummary',
    domain: 'progress',
    translations: {
      'zh-HK': '{phase} 已延誤 {days} 天。',
      en: '{phase} is delayed by {days} days.',
      'zh-CN': '{phase} 已延误 {days} 天。',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'progressDelayWarning',
    domain: 'progress',
    translations: {
      'zh-HK': '延誤預警',
      en: 'Delay Warning',
      'zh-CN': '延误预警',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'progressPhaseMasonryFinishing',
    domain: 'progress',
    translations: {
      'zh-HK': '泥水及收口階段',
      en: 'Masonry & finishing',
      'zh-CN': '泥水及收口阶段',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'progressPhasePlanningQuotation',
    domain: 'progress',
    translations: {
      'zh-HK': '方案及報價階段',
      en: 'Planning & quotation',
      'zh-CN': '方案及报价阶段',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'progressMilestoneOwnerConfirm',
    domain: 'progress',
    translations: {
      'zh-HK': '下一里程碑等待業主確認',
      en: 'Next milestone awaiting owner confirmation',
      'zh-CN': '下一里程碑等待业主确认',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'progressMilestoneAwaitQuote',
    domain: 'progress',
    translations: {
      'zh-HK': '等待報價回覆',
      en: 'Awaiting quotation response',
      'zh-CN': '等待报价回复',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorInfoTitle',
    domain: 'dashboard',
    translations: {
      'zh-HK': '承包商資訊',
      en: 'Contractor Information',
      'zh-CN': '承包商信息',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorStatusValid',
    domain: 'dashboard',
    translations: {
      'zh-HK': 'BR 已驗證',
      en: 'Verified BR',
      'zh-CN': 'BR 已验证',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorStatusExpiring',
    domain: 'dashboard',
    translations: {
      'zh-HK': 'BR 即將到期',
      en: 'BR expiring soon',
      'zh-CN': 'BR 即将到期',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorStatusExpired',
    domain: 'dashboard',
    translations: {
      'zh-HK': 'BR 已過期',
      en: 'Expired BR',
      'zh-CN': 'BR 已过期',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorStatusUnverified',
    domain: 'dashboard',
    translations: {
      'zh-HK': 'BR 未驗證',
      en: 'Unverified BR',
      'zh-CN': 'BR 未验证',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorNeedsAttention',
    domain: 'dashboard',
    translations: {
      'zh-HK': '需要留意',
      en: 'Needs Attention',
      'zh-CN': '需要留意',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorVerified',
    domain: 'dashboard',
    translations: {
      'zh-HK': '已認證',
      en: 'Verified',
      'zh-CN': '已认证',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'contractorProfileLink',
    domain: 'dashboard',
    translations: {
      'zh-HK': '查看承包商檔案',
      en: 'View Contractor Profile',
      'zh-CN': '查看承包商档案',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'roomTypeLivingDining',
    domain: 'budget',
    translations: {
      'zh-HK': '客飯廳',
      en: 'Living & Dining',
      'zh-CN': '客饭厅',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'roomTypeKitchen',
    domain: 'budget',
    translations: {
      'zh-HK': '廚房',
      en: 'Kitchen',
      'zh-CN': '厨房',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'roomTypeBedroom',
    domain: 'budget',
    translations: {
      'zh-HK': '睡房',
      en: 'Bedroom',
      'zh-CN': '卧室',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
  {
    key: 'roomTypeBathroom',
    domain: 'budget',
    translations: {
      'zh-HK': '浴室',
      en: 'Bathroom',
      'zh-CN': '浴室',
    },
    reviewStatus: 'approved',
    reviewedBy: 'product-i18n',
    reviewedAt: '2026-04-04T00:00:00+08:00',
  },
] as const

export function listFeatureCatalogEntries(): FeatureCatalogEntry[] {
  return featureCatalog.map((entry) => ({ ...entry, translations: { ...entry.translations } }))
}

export function getFeatureCatalogEntry(key: string) {
  return featureCatalog.find((entry) => entry.key === key) ?? null
}

export function getFeatureCatalogCoverage() {
  const totalEntries = featureCatalog.length
  const completeEntries = featureCatalog.filter((entry) =>
    entry.translations['zh-HK'] && entry.translations.en && entry.translations['zh-CN'],
  ).length
  const approvedEntries = featureCatalog.filter((entry) => entry.reviewStatus === 'approved').length
  const pendingReview = featureCatalog
    .filter((entry) => entry.reviewStatus !== 'approved')
    .map((entry) => entry.key)

  return {
    totalEntries,
    completeEntries,
    approvedEntries,
    pendingReview,
  }
}

export function resolveFeatureCatalogMessage(key: string, requestedLocale: SupportedLocale) {
  const entry = getFeatureCatalogEntry(key)
  if (!entry) {
    return key
  }

  const locale = coerceSupportedLocale(requestedLocale)
  return entry.translations[locale] ?? entry.translations[DEFAULT_LOCALE]
}

export function getReleaseReadinessReport(releaseTag = 'current') {
  const incompleteKeys = featureCatalog
    .filter(
      (entry) => !entry.translations['zh-HK'] || !entry.translations.en || !entry.translations['zh-CN'],
    )
    .map((entry) => entry.key)
  const unapprovedKeys = featureCatalog
    .filter((entry) => entry.reviewStatus !== 'approved')
    .map((entry) => entry.key)
  const blockingKeys = Array.from(new Set([...incompleteKeys, ...unapprovedKeys]))

  return {
    releaseTag,
    requiredLocales: ['zh-HK', 'en', 'zh-CN'] as const,
    incompleteKeys,
    unapprovedKeys,
    blockingKeys,
    releaseReady: blockingKeys.length === 0,
    reviewers: Array.from(new Set(featureCatalog.map((entry) => entry.reviewedBy).filter(Boolean))) as string[],
    status: blockingKeys.length === 0 ? 'pass' : 'fail',
  } as const
}

export function assertFeatureCatalogReleaseReady(releaseTag = 'current') {
  const report = getReleaseReadinessReport(releaseTag)

  if (!report.releaseReady) {
    throw new Error(`i18n_release_blocked:${report.blockingKeys.join(',')}`)
  }

  return report
}

export function getTranslationReviewStatus(releaseTag = 'current') {
  const coverage = getFeatureCatalogCoverage()
  const readiness = getReleaseReadinessReport(releaseTag)

  return {
    releaseTag,
    reviewedKeys: coverage.approvedEntries,
    pendingKeys: readiness.blockingKeys.length,
    blockingKeys: readiness.blockingKeys,
    reviewers: readiness.reviewers,
    status: readiness.status,
  } as const
}
