import type { PaymentMethod } from './types/payments.types'

export const SUPPORTED_PAYMENT_METHODS: PaymentMethod[] = ['card', 'fps_qr', 'ewallet', 'bank_transfer']

export const SUPPORTED_EWALLETS = ['alipay_hk', 'wechat_pay_hk', 'octopus_wallet'] as const

export const LEGAL_PAYMENT_REMINDERS = {
  highRisk: '高風險付款操作，請先確認里程碑驗收及爭議狀態後再繼續。',
  finalPayment: '尾款應於完成驗收及重大缺陷處理後才釋放。',
}

export const PAYMENT_REPLAY_WINDOW_MS = 10 * 60 * 1000
export const DISPUTE_ESCALATION_DAYS = 14
export const RETENTION_YEARS = 7
