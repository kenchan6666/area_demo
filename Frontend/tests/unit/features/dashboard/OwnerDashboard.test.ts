import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { OwnerDashboardPage } from '../../../../src/features/dashboard/OwnerDashboardPage'
import { SessionPolicyProvider } from '../../../../src/services/sessionPolicy'

vi.mock('../../../../src/app/store', () => ({
  useUiStore: vi.fn(() => ({
    runtimeState: {
      roleType: 'owner',
      scopeType: 'assigned_project',
      riskState: 'normal',
      verificationState: 'verified',
      viewportMode: 'desktop',
      locale: 'zh-HK',
      activeProjectId: 'proj-hk-001',
      chatbotStatus: 'healthy',
    },
    setRuntimeState: vi.fn(),
    setLocale: vi.fn(),
    setActiveProjectId: vi.fn(),
    setChatbotStatus: vi.fn(),
  })),
}))

describe('OwnerDashboardPage', () => {
  function renderDashboard() {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          SessionPolicyProvider,
          null,
          React.createElement(OwnerDashboardPage),
        ),
      ),
    )
  }

  it('renders owner dashboard cards and quick tools', () => {
    renderDashboard()

    expect(screen.getByRole('heading', { name: /owner\s+menu/i })).toBeInTheDocument()
    expect(screen.getByText('Budget Protection')).toBeInTheDocument()
    expect(screen.getByText('Gantt Progress Snapshot')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'AI驗收' })).toBeInTheDocument()
  })

  it('maps red account risk to critical banner state', async () => {
    const storeModule = await import('../../../../src/app/store')
    const mockedUseUiStore = vi.mocked(storeModule.useUiStore)
    mockedUseUiStore.mockReturnValue({
      runtimeState: {
        roleType: 'owner',
        scopeType: 'assigned_project',
        riskState: 'red',
        verificationState: 'verified',
        viewportMode: 'desktop',
        locale: 'zh-HK',
        activeProjectId: 'proj-hk-001',
        chatbotStatus: 'healthy',
      },
      setRuntimeState: vi.fn(),
      setLocale: vi.fn(),
      setActiveProjectId: vi.fn(),
      setChatbotStatus: vi.fn(),
    })

    renderDashboard()

    expect(screen.getByText('項目風險預警')).toBeInTheDocument()
    expect(screen.getByText(/需要即時處理/i)).toBeInTheDocument()
  })

  it('shows threshold-related progress and budget values', () => {
    renderDashboard()

    expect(screen.getByText(/泥水及收口階段/i)).toBeInTheDocument()
    expect(screen.getByText(/Current variance: 22.4%/i)).toBeInTheDocument()
  })
})
