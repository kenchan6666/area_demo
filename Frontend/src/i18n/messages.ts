import type { SupportedLocale } from '../types/domain'
import { resolveDisplayLocale } from './policy'

export type MessageContext = 'legal' | 'ui'
export type MessageLocale = SupportedLocale

const messages = {
  legal: {
    sessionExpiredTitle: {
      'zh-HK': '閒置逾時，請重新驗證以繼續受保護操作。',
      en: 'Session expired. Re-authenticate to continue protected actions.',
      'zh-CN': '工作阶段已超时，请重新验证后再继续受保护操作。',
    },
    accessDeniedTitle: {
      'zh-HK': '存取被拒，請按照角色及資料範圍權限操作。',
      en: 'Access denied under current role and scope policy.',
      'zh-CN': '访问已被拒绝，请根据当前角色及数据范围策略操作。',
    },
    contractManagementDisclaimer: {
      'zh-HK': '本平台只提供一般法律資訊與提醒，不構成個別法律意見。',
      en: 'This platform provides general legal information only and not legal advice.',
      'zh-CN': '本平台只提供一般法律信息与提醒，不构成个别法律意见。',
    },
  },
  ui: {
    mobileJourneyLabel: {
      'zh-HK': '流動工作流程',
      en: 'Mobile workflow',
      'zh-CN': '移动工作流程',
    },
    reviewPrototypeLabel: {
      'zh-HK': '原型審視版本',
      en: 'Prototype review build',
      'zh-CN': '原型审视版本',
    },
    topNavHome: {
      'zh-HK': '首頁',
      en: 'Home',
      'zh-CN': '首页',
    },
    topNavProjects: {
      'zh-HK': '我的項目',
      en: 'My Projects',
      'zh-CN': '我的项目',
    },
    topNavTools: {
      'zh-HK': '裝修工具',
      en: 'Renovation Tools',
      'zh-CN': '装修工具',
    },
    topNavContracts: {
      'zh-HK': '合同支付',
      en: 'Contracts & Payments',
      'zh-CN': '合同支付',
    },
    topNavSupport: {
      'zh-HK': '客服中心',
      en: 'Support Center',
      'zh-CN': '客服中心',
    },
    sideNavAreaCalc: {
      'zh-HK': '面積計算',
      en: 'Area Calculation',
      'zh-CN': '面积计算',
    },
    sideNavBudget: {
      'zh-HK': '預算報價',
      en: 'Budget & Quotation',
      'zh-CN': '预算报价',
    },
    sideNavProgress: {
      'zh-HK': '進度跟蹤',
      en: 'Progress Tracking',
      'zh-CN': '进度跟踪',
    },
    sideNavContracts: {
      'zh-HK': '合同管理',
      en: 'Contract Management',
      'zh-CN': '合同管理',
    },
    contractManagementTitle: {
      'zh-HK': '合同管理',
      en: 'Contract Management',
      'zh-CN': '合同管理',
    },
    contractManagementIntro: {
      'zh-HK': '管理裝修合約草稿、風險檢查、簽署與爭議證據。',
      en: 'Manage contract drafts, risk checks, signatures, and dispute evidence.',
      'zh-CN': '管理合同草稿、风险检查、签署与争议证据。',
    },
    contractManagementDraftStatus: {
      'zh-HK': '草稿',
      en: 'Draft',
      'zh-CN': '草稿',
    },
    contractManagementRiskPending: {
      'zh-HK': '待完成風險檢查',
      en: 'Risk scan pending',
      'zh-CN': '待完成风险检查',
    },
    sideNavAcceptance: {
      'zh-HK': '驗收中心',
      en: 'Acceptance Center',
      'zh-CN': '验收中心',
    },
    sideNavPayments: {
      'zh-HK': '支付管理',
      en: 'Payments',
      'zh-CN': '支付管理',
    },
    sideNavEvidence: {
      'zh-HK': '證據包',
      en: 'Evidence Pack',
      'zh-CN': '证据包',
    },
    sideNavProfile: {
      'zh-HK': '個人中心',
      en: 'Profile',
      'zh-CN': '个人中心',
    },
    projectSwitcherLabel: {
      'zh-HK': '當前項目',
      en: 'Active Project',
      'zh-CN': '当前项目',
    },
    chatbotOutageLabel: {
      'zh-HK': '聊天機器人暫時無法使用，請前往客服中心。',
      en: 'Chat assistant is temporarily unavailable. Use Support Center.',
      'zh-CN': '聊天机器人暂时无法使用，请前往客服中心。',
    },
    hiddenNavLabel: {
      'zh-HK': '承包商信用管理',
      en: 'Contractor Credit Management',
      'zh-CN': '承包商信用管理',
    },
    footerPrivacy: {
      'zh-HK': '私隱政策 PDPO',
      en: 'Privacy Policy PDPO',
      'zh-CN': '隐私政策 PDPO',
    },
    footerPayments: {
      'zh-HK': 'FPS / Octopus',
      en: 'FPS / Octopus',
      'zh-CN': 'FPS / Octopus',
    },
    footerCopyright: {
      'zh-HK': '© Hong Kong Reno Platform',
      en: '© Hong Kong Reno Platform',
      'zh-CN': '© Hong Kong Reno Platform',
    },
  },
} as const

export function resolveMessage(
  key: keyof (typeof messages)['legal'],
  requestedLocale: MessageLocale,
  context: 'legal',
): string
export function resolveMessage(
  key: keyof (typeof messages)['ui'],
  requestedLocale: MessageLocale,
  context: 'ui',
): string
export function resolveMessage(
  key: keyof (typeof messages)['legal'] | keyof (typeof messages)['ui'],
  requestedLocale: MessageLocale,
  context: MessageContext,
) {
  const locale = resolveDisplayLocale({ requestedLocale, isLegalCopy: context === 'legal' })

  if (context === 'legal') {
    return messages.legal[key as keyof (typeof messages)['legal']][locale]
  }

  return messages.ui[key as keyof (typeof messages)['ui']][locale]
}