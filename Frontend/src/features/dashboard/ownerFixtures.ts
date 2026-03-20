import type { ChatbotServiceStatus, OwnerNavigationItem, Project } from '../../types/domain'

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

export type OwnerQuickTool = {
  id: 'ai-acceptance' | 'floor-plan' | 'budget-lock' | 'contract-generate' | 'evidence-export'
  label: string
  route: string
  requiresUnlockedBudget?: boolean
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

export type OwnerDashboardFixture = {
  projects: Project[]
  navbarLinks: OwnerNavigationItem[]
  sidebarLinks: OwnerNavigationItem[]
  risk: OwnerDashboardRiskFixture
  budget: OwnerBudgetFixture
  progress: OwnerProgressFixture
  quickTools: OwnerQuickTool[]
  contractor: OwnerContractorFixture
  chatbot: ChatbotServiceStatus
  footer: OwnerFooterFixture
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
  { navKey: 'budget', label: '預算報價', route: '/budget', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'progress', label: '進度跟蹤', route: '/progress', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'contracts', label: '合同管理', route: '/contracts', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'acceptance', label: '驗收中心', route: '/acceptance', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'payments', label: '支付管理', route: '/payments', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'evidence', label: '證據包', route: '/evidence', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'profile', label: '個人中心', route: '/profile', visibility: 'visible', accessOnDirectRoute: 'allowed', area: 'sidebar' },
  { navKey: 'contractor-credit-management', label: '承包商信用管理', route: '/contractor-credit-management', visibility: 'hidden', accessOnDirectRoute: 'forbidden', area: 'sidebar' },
]

const PROJECT_VARIANTS: Record<string, Omit<OwnerDashboardFixture, 'projects' | 'navbarLinks' | 'sidebarLinks'>> = {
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
    quickTools: [
      { id: 'floor-plan', label: '平面圖', route: '/floor-plan' },
      { id: 'budget-lock', label: '預算鎖', route: '/budget', requiresUnlockedBudget: false },
      { id: 'ai-acceptance', label: 'AI驗收', route: '/acceptance' },
      { id: 'contract-generate', label: '合同生成', route: '/contracts' },
      { id: 'evidence-export', label: '證據導出', route: '/evidence' },
    ],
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
    quickTools: [
      { id: 'floor-plan', label: '平面圖', route: '/floor-plan' },
      { id: 'budget-lock', label: '預算鎖', route: '/budget', requiresUnlockedBudget: true },
      { id: 'ai-acceptance', label: 'AI驗收', route: '/acceptance' },
      { id: 'contract-generate', label: '合同生成', route: '/contracts' },
      { id: 'evidence-export', label: '證據導出', route: '/evidence' },
    ],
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

export function selectOwnerDashboardFixture(activeProjectId = 'proj-hk-001'): OwnerDashboardFixture {
  const selectedProjectVariant = PROJECT_VARIANTS[activeProjectId] ?? PROJECT_VARIANTS['proj-hk-001']

  return {
    projects: OWNER_PROJECTS,
    navbarLinks: NAVBAR_LINKS,
    sidebarLinks: SIDEBAR_LINKS,
    ...selectedProjectVariant,
  }
}

export function selectProjectFixtureById(projectId: string) {
  return OWNER_PROJECTS.find((project) => project.projectId === projectId) ?? OWNER_PROJECTS[0]
}

export function selectVisibleSidebarLinks() {
  return SIDEBAR_LINKS.filter((link) => link.visibility === 'visible')
}

export function selectRiskFixtureByLevel(level: OwnerRiskLevel): OwnerDashboardRiskFixture {
  const riskByLevel: Record<OwnerRiskLevel, OwnerDashboardRiskFixture> = {
    safe: {
      level: 'safe',
      title: 'Green Risk State',
      message: 'All tracked metrics are within expected renovation baseline.',
    },
    warning: {
      level: 'warning',
      title: 'Orange Risk State',
      message: 'Schedule drift detected. Confirmation and mitigation are required.',
    },
    critical: {
      level: 'critical',
       title: '項目風險預警',
       message: '預算和工期已超出門檻，需要即時處理。',
    },
  }

  return riskByLevel[level]
}
