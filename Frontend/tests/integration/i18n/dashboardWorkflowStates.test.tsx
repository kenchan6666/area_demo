import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { OwnerDashboardPage } from '../../../src/features/dashboard/OwnerDashboardPage'
import { SessionPolicyProvider } from '../../../src/services/sessionPolicy'

const mockedUseUiStore = vi.fn()

vi.mock('../../../src/app/store', () => ({
  useUiStore: () => mockedUseUiStore(),
}))

describe('dashboard workflow states localization', () => {
  it('renders English budget and progress workflow cards when locale is en', () => {
    mockedUseUiStore.mockReturnValue({
      runtimeState: {
        roleType: 'owner',
        scopeType: 'assigned_project',
        riskState: 'normal',
        verificationState: 'verified',
        viewportMode: 'desktop',
        locale: 'en',
        activeProjectId: 'proj-hk-001',
        chatbotStatus: 'healthy',
      },
      setRuntimeState: vi.fn(),
      setLocale: vi.fn(),
      setActiveProjectId: vi.fn(),
      setChatbotStatus: vi.fn(),
    })

    render(
      <MemoryRouter>
        <SessionPolicyProvider>
          <OwnerDashboardPage />
        </SessionPolicyProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText('Budget Protection')).toBeInTheDocument()
    expect(screen.getByText('Current variance: 22.4% against reference baseline.')).toBeInTheDocument()
    expect(screen.getByText('Budget locked pending homeowner confirmation.')).toBeInTheDocument()
    expect(screen.getByText('Gantt Progress Snapshot')).toBeInTheDocument()
    expect(screen.getByText('Masonry & finishing is delayed by 3 days.')).toBeInTheDocument()
    expect(screen.getByText('Next milestone awaiting owner confirmation')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Contractor Information' })).toBeInTheDocument()
    expect(screen.getByText('Verified BR')).toBeInTheDocument()
  })
})
