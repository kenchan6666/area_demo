import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { OwnerDashboardPage } from '../../../../src/features/dashboard/OwnerDashboardPage'
import * as ownerFixtureModule from '../../../../src/features/dashboard/ownerFixtures'
import { SessionPolicyProvider } from '../../../../src/services/sessionPolicy'

vi.mock('../../../../src/app/store', () => ({
  useUiStore: vi.fn(() => ({
    runtimeState: {
      roleType: 'owner',
      scopeType: 'assigned_project',
      riskState: 'orange',
      verificationState: 'verified',
      viewportMode: 'desktop',
    },
    setRuntimeState: vi.fn(),
  })),
}))

describe('Owner dashboard fixture data flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('renders injected fixture values across risk, cards, and quick tools', () => {
    vi.spyOn(ownerFixtureModule, 'selectOwnerDashboardFixture').mockReturnValue({
      risk: {
        level: 'warning',
        title: 'Fixture Orange State',
        message: 'Fixture message: monitor this project state.',
      },
      budget: {
        variancePercent: 31.8,
        isLocked: true,
        lockLabel: 'Fixture lock enabled',
        extraWorkCta: 'Approve fixture extra-work',
      },
      progress: {
        phaseLabel: 'Fixture Phase C',
        delayedDays: 5,
        milestoneLabel: 'Fixture milestone blocked',
      },
      quickTools: [
        { id: 'ai-acceptance', label: 'Fixture AI Acceptance' },
        { id: 'chatbot', label: 'Fixture Chatbot' },
        { id: 'floor-plan', label: 'Fixture Floor Plan' },
        { id: 'evidence-export', label: 'Fixture Export Evidence' },
      ],
    })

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

    expect(screen.getByText('Fixture Orange State')).toBeInTheDocument()
    expect(screen.getByText(/Current variance: 31.8%/i)).toBeInTheDocument()
    expect(screen.getByText(/Fixture Phase C is delayed by 5 days/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fixture Chatbot' })).toBeInTheDocument()
  })
})
