import React from 'react'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { beforeEach, vi } from 'vitest'

import { StoreProvider } from '../../../../src/app/store'
import { ChatbotMobilePanel } from '../../../../src/features/dashboard/components/ChatbotMobilePanel'
import { SessionPolicyProvider } from '../../../../src/services/sessionPolicy'

function renderWithRouter(ui: React.ReactElement) {
  return render(
    <BrowserRouter>
      <StoreProvider>
        <SessionPolicyProvider>{ui}</SessionPolicyProvider>
      </StoreProvider>
    </BrowserRouter>,
  )
}

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', {
    value: {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    },
    configurable: true,
  })
})

describe('ChatbotMobilePanel', () => {
  it('renders outage fallback message and support link when unavailable', () => {
    renderWithRouter(
      <ChatbotMobilePanel
        chatbot={{
          status: 'unavailable',
          outageMessage: '聊天機器人維護中',
          fallbackSupportRoute: '/portal/owner/support',
        }}
      />,
    )

    expect(screen.getByTestId('chatbot-outage-message')).toBeTruthy()
    expect(screen.getByText('聊天機器人維護中')).toBeTruthy()
    const link = screen.getByRole('link', { name: '客服中心' })
    expect(link.getAttribute('href')).toBe('/portal/owner/support')
  })
})
