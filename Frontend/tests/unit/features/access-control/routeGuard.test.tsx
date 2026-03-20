import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { RouteGuard } from '../../../../src/features/access-control/routeGuard'
import * as sessionPolicyModule from '../../../../src/services/sessionPolicy'
import * as uiStoreModule from '../../../../src/app/store'

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    Navigate: ({ to }: { to: string }) => <div data-testid="navigate-target">{to}</div>,
  }
})

describe('RouteGuard', () => {
  it('navigates to forbidden when session has expired', () => {
    vi.spyOn(sessionPolicyModule, 'useSessionPolicy').mockReturnValue({
      idleTimeoutMinutes: 30,
      warningLeadSeconds: 120,
      isSessionExpired: true,
      expiresAt: null,
      refreshActivity: vi.fn(),
      expireSession: vi.fn(),
    })

    vi.spyOn(uiStoreModule, 'useUiStore').mockReturnValue({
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
    })

    render(
      <RouteGuard targetKey="/dashboard">
        <div>Allowed Content</div>
      </RouteGuard>,
    )

    expect(screen.getByTestId('navigate-target')).toHaveTextContent('/forbidden?reason=session_expired')
  })

  it('renders children when route resolves as visible', () => {
    vi.spyOn(sessionPolicyModule, 'useSessionPolicy').mockReturnValue({
      idleTimeoutMinutes: 30,
      warningLeadSeconds: 120,
      isSessionExpired: false,
      expiresAt: Date.now() + 1000,
      refreshActivity: vi.fn(),
      expireSession: vi.fn(),
    })

    vi.spyOn(uiStoreModule, 'useUiStore').mockReturnValue({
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
    })

    render(
      <RouteGuard targetKey="/dashboard">
        <div>Allowed Content</div>
      </RouteGuard>,
    )

    expect(screen.getByText('Allowed Content')).toBeInTheDocument()
  })

  it('navigates to forbidden for owner hidden deep links', () => {
    vi.spyOn(sessionPolicyModule, 'useSessionPolicy').mockReturnValue({
      idleTimeoutMinutes: 30,
      warningLeadSeconds: 120,
      isSessionExpired: false,
      expiresAt: Date.now() + 1000,
      refreshActivity: vi.fn(),
      expireSession: vi.fn(),
    })

    vi.spyOn(uiStoreModule, 'useUiStore').mockReturnValue({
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
    })

    render(
      <RouteGuard targetKey="/contractor-credit-management">
        <div>Hidden Content</div>
      </RouteGuard>,
    )

    expect(screen.getByTestId('navigate-target')).toHaveTextContent('/forbidden?reason=role_scope_denied')
  })
})
