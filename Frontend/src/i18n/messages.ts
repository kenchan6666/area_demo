import type { SupportedLocale } from '../types/domain'
import { resolveDisplayLocale } from './policy'

export type MessageContext = 'legal' | 'ui'
export type MessageLocale = SupportedLocale

const messages = {
  legal: {
    sessionExpiredTitle: {
      'zh-HK': '閒置逾時，請重新驗證以繼續受保護操作。',
      en: 'Session expired. Re-authenticate to continue protected actions.',
      'zh-GB': '工作階段已逾時，請重新驗證後再繼續受保護操作。',
    },
    accessDeniedTitle: {
      'zh-HK': '存取被拒，請按照角色及資料範圍權限操作。',
      en: 'Access denied under current role and scope policy.',
      'zh-GB': '存取已被拒絕，請依據目前角色及資料範圍政策操作。',
    },
  },
  ui: {
    mobileJourneyLabel: {
      'zh-HK': '流動工作流程',
      en: 'Mobile workflow',
      'zh-GB': '流動工作流程',
    },
    reviewPrototypeLabel: {
      'zh-HK': '原型審視版本',
      en: 'Prototype review build',
      'zh-GB': '原型審視版本',
    },
    topNavHome: {
      'zh-HK': '首頁',
      en: 'Home',
      'zh-GB': '首頁',
    },
    topNavProjects: {
      'zh-HK': '我的項目',
      en: 'My Projects',
      'zh-GB': '我的項目',
    },
    topNavTools: {
      'zh-HK': '裝修工具',
      en: 'Renovation Tools',
      'zh-GB': '裝修工具',
    },
    topNavContracts: {
      'zh-HK': '合同支付',
      en: 'Contracts & Payments',
      'zh-GB': '合同支付',
    },
    topNavSupport: {
      'zh-HK': '客服中心',
      en: 'Support Center',
      'zh-GB': '客服中心',
    },
    sideNavAreaCalc: {
      'zh-HK': '面積計算',
      en: 'Area Calculation',
      'zh-GB': '面積計算',
    },
    sideNavBudget: {
      'zh-HK': '預算報價',
      en: 'Budget & Quotation',
      'zh-GB': '預算報價',
    },
    sideNavProgress: {
      'zh-HK': '進度跟蹤',
      en: 'Progress Tracking',
      'zh-GB': '進度跟蹤',
    },
    sideNavContracts: {
      'zh-HK': '合同管理',
      en: 'Contract Management',
      'zh-GB': '合同管理',
    },
    sideNavAcceptance: {
      'zh-HK': '驗收中心',
      en: 'Acceptance Center',
      'zh-GB': '驗收中心',
    },
    sideNavPayments: {
      'zh-HK': '支付管理',
      en: 'Payments',
      'zh-GB': '支付管理',
    },
    sideNavEvidence: {
      'zh-HK': '證據包',
      en: 'Evidence Pack',
      'zh-GB': '證據包',
    },
    sideNavProfile: {
      'zh-HK': '個人中心',
      en: 'Profile',
      'zh-GB': '個人中心',
    },
    projectSwitcherLabel: {
      'zh-HK': '當前項目',
      en: 'Active Project',
      'zh-GB': '當前項目',
    },
    chatbotOutageLabel: {
      'zh-HK': '聊天機器人暫時無法使用，請前往客服中心。',
      en: 'Chat assistant is temporarily unavailable. Use Support Center.',
      'zh-GB': '聊天機器人暫時無法使用，請前往客服中心。',
    },
    hiddenNavLabel: {
      'zh-HK': '承包商信用管理',
      en: 'Contractor Credit Management',
      'zh-GB': '承包商信用管理',
    },
    footerPrivacy: {
      'zh-HK': '私隱政策 PDPO',
      en: 'Privacy Policy PDPO',
      'zh-GB': '私隱政策 PDPO',
    },
    footerPayments: {
      'zh-HK': 'FPS / Octopus',
      en: 'FPS / Octopus',
      'zh-GB': 'FPS / Octopus',
    },
    footerCopyright: {
      'zh-HK': '© Hong Kong Reno Platform',
      en: '© Hong Kong Reno Platform',
      'zh-GB': '© Hong Kong Reno Platform',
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