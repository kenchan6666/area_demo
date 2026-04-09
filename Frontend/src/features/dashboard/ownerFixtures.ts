import type { ChatbotServiceStatus, OwnerNavigationItem, Project, SupportedLocale } from '../../types/domain'
import { resolveFeatureCatalogMessage } from '../../i18n/featureCatalog'

export type OwnerRiskLevel = 'safe' | 'warning' | 'critical'

export type OwnerDashboardRiskFixture = {
  level: OwnerRiskLevel
  title: string
  message: string
}

export type OwnerBudgetFixture = {
  variancePercent: number
  isLocked: boolean
  lockLabel: string
  extraWorkCta: string
}

export type OwnerProgressFixture = {
  phaseLabel: string
  delayedDays: number
  milestoneLabel: string
}

export type OwnerContractorFixture = {
  name: string
  brStatus: 'valid' | 'expiring' | 'expired' | 'unverified'
  profileLink: string
}

export type OwnerFooterFixture = {
  privacyLabel: string
  paymentLabel: string
  copyrightLabel: string
}

export type QuickToolFixture = {
  key: 'floor_plan' | 'budget_lock' | 'ai_acceptance' | 'contract_generate' | 'evidence_export'
  label: string
  routeOrAction: string
}

export type OwnerDashboardFixture = {
  projects: Project[]
  navbarLinks: OwnerNavigationItem[]
  sidebarLinks: OwnerNavigationItem[]
  risk: OwnerDashboardRiskFixture
  budget: OwnerBudgetFixture
  progress: OwnerProgressFixture
  contractor: OwnerContractorFixture
  chatbot: ChatbotServiceStatus
  footer: OwnerFooterFixture
  quickTools: QuickToolFixture[]
}

function localizeLabel(locale: SupportedLocale, zhHK: string, en: string, zhCN: string) {
  if (locale === 'en') {
    return en
  }

  if (locale === 'zh-CN') {
    return zhCN
  }

  return zhHK
}

function getQuickTools(locale: SupportedLocale): QuickToolFixture[] {
  return [
    { key: 'floor_plan', label: localizeLabel(locale, '平面圖', 'Floor Plan', '平面图'), routeOrAction: '/floor-plan' },
    { key: 'budget_lock', label: localizeLabel(locale, '預算鎖', 'Budget Lock', '预算锁'), routeOrAction: 'budget_lock' },
    { key: 'ai_acceptance', label: localizeLabel(locale, 'AI驗收', 'AI Acceptance', 'AI验收'), routeOrAction: '/acceptance' },
    { key: 'contract_generate', label: localizeLabel(locale, '合同生成', 'Generate Contract', '合同生成'), routeOrAction: '/contracts' },
    { key: 'evidence_export', label: localizeLabel(locale, '證據導出', 'Evidence Export', '证据导出'), routeOrAction: '/evidence' },
  ]
}

const OWNER_PROJECTS: Project[] = [
  {
    projectId: 'proj-hk-001',
    ownerId: 'owner-001',
    name: '九龍塘住宅翻新',
    status: 'active',
    riskState: 'critical',
  },
  {
    projectId: 'proj-hk-002',
    ownerId: 'owner-001',
    name: '將軍澳單位改善工程',
    status: 'planning',
    riskState: 'warning',
  },
]

const NAVBAR_LINKS: OwnerNavigationItem[] = [
  { navKey: 'home', label: '首頁', route: '/dashboard', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'navbar' },
  { navKey: 'projects', label: '我的項目', route: '/dashboard', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'navbar' },
  { navKey: 'tools', label: '裝修工具', route: '/area-calculation', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'navbar' },
  { navKey: 'contracts', label: '合同支付', route: '/contracts', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'navbar' },
  { navKey: 'support', label: '客服中心', route: '/support', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'navbar' },
]

const SIDEBAR_LINKS: OwnerNavigationItem[] = [
  { navKey: 'my-projects', label: '我的項目', route: '/dashboard', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'area-calculation', label: '面積計算', route: '/area-calculation', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'renovation-selection', label: '選擇裝修', route: '/renovation-selection', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'budget', label: '預算報價', route: '/budget', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'progress', label: '進度跟蹤', route: '/progress', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'contracts', label: '合同管理', route: '/contracts', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'acceptance', label: '驗收中心', route: '/acceptance', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'payments', label: '支付管理', route: '/payments', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'evidence', label: '證據包', route: '/evidence', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'profile', label: '個人中心', route: '/profile', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'contractor-credit-management', label: '承包商信用管理', route: '/contractor-credit-management', visibility: 'hidden', accessOnDirectRoute: 'forbidden', area: 'sidebar' },
]

const PROJECT_VARIANTS: Record<
  string,
  Omit<OwnerDashboardFixture, 'projects' | 'navbarLinks' | 'sidebarLinks' | 'quickTools'>
> = {
  'proj-hk-001': {
    risk: {
      level: 'critical',
      title: '項目風險預警',
      message: '預算和工期已超出門檻，需要即時處理。',
    },
    budget: {
      variancePercent: 22.4,
      isLocked: true,
      lockLabel: '預算已鎖定，等待業主確認。',
      extraWorkCta: '審批額外工程',
    },
    progress: {
      phaseLabel: '泥水及收口階段',
      delayedDays: 3,
      milestoneLabel: '下一里程碑等待業主確認',
    },
    contractor: {
      name: '恒信工程有限公司',
      brStatus: 'valid',
      profileLink: '/contractor-profile',
    },
    chatbot: {
      status: 'healthy',
      monthlyAvailabilityPct: 99.3,
      fallbackSupportRoute: '/support',
    },
    footer: {
      privacyLabel: '私隱政策 PDPO',
      paymentLabel: 'FPS / Octopus',
      copyrightLabel: '© Hong Kong Reno Platform',
    },
  },
  'proj-hk-002': {
    risk: {
      level: 'warning',
      title: '項目風險預警',
      message: '工期出現輕微偏差，請留意承包商更新。',
    },
    budget: {
      variancePercent: 8.6,
      isLocked: false,
      lockLabel: '預算可編輯',
      extraWorkCta: '編輯預算',
    },
    progress: {
      phaseLabel: '方案及報價階段',
      delayedDays: 1,
      milestoneLabel: '等待報價回覆',
    },
    contractor: {
      name: '尚未分配承包商',
      brStatus: 'unverified',
      profileLink: '/support',
    },
    chatbot: {
      status: 'degraded',
      monthlyAvailabilityPct: 99.0,
      outageMessage: '聊天機器人暫時不穩定，請改用客服中心。',
      fallbackSupportRoute: '/support',
    },
    footer: {
      privacyLabel: '私隱政策 PDPO',
      paymentLabel: 'FPS / Octopus',
      copyrightLabel: '© Hong Kong Reno Platform',
    },
  },
}

export function selectOwnerDashboardFixture(activeProjectId = 'proj-hk-001', locale: SupportedLocale = 'zh-HK'): OwnerDashboardFixture {
  const selectedProjectVariant = PROJECT_VARIANTS[activeProjectId] ?? PROJECT_VARIANTS['proj-hk-001']

  const budget = {
    ...selectedProjectVariant.budget,
    lockLabel: selectedProjectVariant.budget.isLocked
      ? resolveFeatureCatalogMessage('budgetLockedPending', locale)
      : resolveFeatureCatalogMessage('budgetEditableState', locale),
  }

  const progress = {
    ...selectedProjectVariant.progress,
    phaseLabel:
      activeProjectId === 'proj-hk-001'
        ? resolveFeatureCatalogMessage('progressPhaseMasonryFinishing', locale)
        : resolveFeatureCatalogMessage('progressPhasePlanningQuotation', locale),
    milestoneLabel:
      activeProjectId === 'proj-hk-001'
        ? resolveFeatureCatalogMessage('progressMilestoneOwnerConfirm', locale)
        : resolveFeatureCatalogMessage('progressMilestoneAwaitQuote', locale),
  }

  return {
    projects: OWNER_PROJECTS,
    navbarLinks: NAVBAR_LINKS,
    sidebarLinks: SIDEBAR_LINKS,
    ...selectedProjectVariant,
    budget,
    progress,
    quickTools: getQuickTools(locale),
  }
}

export function selectProjectFixtureById(projectId: string) {
  return OWNER_PROJECTS.find((project) => project.projectId === projectId) ?? OWNER_PROJECTS[0]
}

export function selectVisibleSidebarLinks() {
  return SIDEBAR_LINKS.filter((link) => link.visibility === 'visible')
}

export function selectRiskFixtureByLevel(level: OwnerRiskLevel, locale: SupportedLocale = 'zh-HK'): OwnerDashboardRiskFixture {
  const riskByLevel: Record<OwnerRiskLevel, OwnerDashboardRiskFixture> = {
    safe: {
      level: 'safe',
      title: localizeLabel(locale, '綠色風險狀態', 'Green Risk State', '绿色风险状态'),
      message: localizeLabel(locale, '所有追蹤指標均維持於預期裝修基線內。', 'All tracked metrics are within the expected renovation baseline.', '所有追踪指标均维持在预期装修基线内。'),
    },
    warning: {
      level: 'warning',
      title: localizeLabel(locale, '橙色風險狀態', 'Orange Risk State', '橙色风险状态'),
      message: localizeLabel(locale, '工期出現偏差，需確認並採取緩解措施。', 'Schedule drift detected. Confirmation and mitigation are required.', '工期出现偏差，需确认并采取缓解措施。'),
    },
    critical: {
      level: 'critical',
      title: localizeLabel(locale, '項目風險預警', 'Project Risk Alert', '项目风险预警'),
      message: localizeLabel(locale, '預算和工期已超出門檻，需要即時處理。', 'Budget and schedule thresholds have been exceeded and need immediate action.', '预算和工期已超出门槛，需要立即处理。'),
    },
  }

  return riskByLevel[level]
}
