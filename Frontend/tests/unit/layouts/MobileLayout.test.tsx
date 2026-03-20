import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { MobileModal } from '../../../src/components/MobileModal'
import { OwnerDashboardPage } from '../../../src/features/dashboard/OwnerDashboardPage'
import { SessionPolicyProvider } from '../../../src/services/sessionPolicy'

const mockedUseUiStore = vi.fn()

vi.mock('../../../src/app/store', () => ({
  useUiStore: () => mockedUseUiStore(),
}))

describe('mobile layout primitives', () => {
  it('renders mobile portal shell with tab navigation and mobile modules', () => {
    mockedUseUiStore.mockReturnValue({
      runtimeState: {
        roleType: 'owner',
        scopeType: 'assigned_project',
        riskState: 'orange',
        verificationState: 'verified',
        viewportMode: 'mobile',
      },
      setRuntimeState: vi.fn(),
    })

    render(
      <MemoryRouter>
        <SessionPolicyProvider>
          <OwnerDashboardPage />
        </SessionPolicyProvider>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('mobile-portal-shell')).toBeInTheDocument()
    expect(screen.getByTestId('mobile-tab-nav')).toBeInTheDocument()
    expect(screen.getByTestId('budget-mobile-table')).toBeInTheDocument()
    expect(screen.getByTestId('progress-mobile-timeline')).toBeInTheDocument()
  })

  it('uses fullscreen mode for mobile modal popups', () => {
    mockedUseUiStore.mockReturnValue({
      runtimeState: {
        roleType: 'owner',
        scopeType: 'assigned_project',
        riskState: 'normal',
        verificationState: 'verified',
        viewportMode: 'mobile',
      },
      setRuntimeState: vi.fn(),
    })

    render(
      <MobileModal open onClose={vi.fn()} title="Test modal">
        <div>Body</div>
      </MobileModal>,
    )

    expect(screen.getByTestId('mobile-modal')).toHaveAttribute('data-mode', 'fullscreen')
  })
})