import { describe, expect, it } from 'vitest'

import {
  createChatbotHealthSnapshot,
  resolveChatbotUiState,
} from '../../../src/services/chatbotHealthService'

describe('chatbot fallback contract', () => {
  it('returns a support fallback route when service is unavailable', () => {
    const status = createChatbotHealthSnapshot({
      monthlyAvailabilityPct: 95.4,
      fallbackSupportRoute: '/portal/owner/support',
      outageMessage: '聊天機器人維護中',
    })
    const uiState = resolveChatbotUiState(status)

    expect(status.status).toBe('unavailable')
    expect(uiState.fallbackSupportRoute).toBe('/portal/owner/support')
    expect(uiState.message?.length ?? 0).toBeGreaterThan(0)
    expect(uiState.isDisabled).toBe(true)
  })
})
