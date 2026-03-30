import type { ChatbotServiceStatus } from '../types/domain'
import { recordChatbotAvailabilityState } from './performanceTelemetry'

const CHATBOT_SLO_TARGET = 99.0

export type ChatbotHealthSnapshot = {
  status: ChatbotServiceStatus['status']
  monthlyAvailabilityPct: number
  fallbackSupportRoute: string
  outageMessage?: string
}

export function deriveChatbotHealthStatus(monthlyAvailabilityPct: number): ChatbotServiceStatus['status'] {
  if (monthlyAvailabilityPct >= CHATBOT_SLO_TARGET) {
    return 'healthy'
  }

  if (monthlyAvailabilityPct >= CHATBOT_SLO_TARGET - 1) {
    return 'degraded'
  }

  return 'unavailable'
}

export function createChatbotHealthSnapshot(input: Omit<ChatbotHealthSnapshot, 'status'>): ChatbotHealthSnapshot {
  const status = deriveChatbotHealthStatus(input.monthlyAvailabilityPct)
  return {
    ...input,
    status,
  }
}

export function resolveChatbotUiState(status: ChatbotHealthSnapshot) {
  const isDisabled = status.status !== 'healthy'

  return {
    isDisabled,
    message: isDisabled ? status.outageMessage ?? '聊天機器人暫時無法使用，請前往客服中心。' : undefined,
    fallbackSupportRoute: status.fallbackSupportRoute,
    availabilityTargetMet: status.monthlyAvailabilityPct >= CHATBOT_SLO_TARGET,
  }
}

export function recordChatbotHealthTelemetry(status: ChatbotHealthSnapshot) {
  recordChatbotAvailabilityState({
    status: status.status,
    fallbackSupportRoute: status.fallbackSupportRoute,
    outageMessage: status.outageMessage,
  })
}
