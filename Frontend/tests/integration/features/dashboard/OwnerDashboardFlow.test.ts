import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { OwnerDashboardPage } from '../../../../src/features/dashboard/OwnerDashboardPage'
import { StoreProvider } from '../../../../src/app/store'
import { SessionPolicyProvider } from '../../../../src/services/sessionPolicy'

describe('Owner dashboard fixture data flow', () => {
  it('rebinds risk and card state when active project changes', () => {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          SessionPolicyProvider,
          null,
          React.createElement(StoreProvider, null, React.createElement(OwnerDashboardPage)),
        ),
      ),
    )

    expect(screen.getByText('預算和工期已超出門檻，需要即時處理。')).toBeTruthy()
    expect(screen.getByText(/Current variance: 22.4%/i)).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Active Project:'), {
      target: { value: 'proj-hk-002' },
    })

    expect(screen.getByText('工期出現輕微偏差，請留意承包商更新。')).toBeTruthy()
    expect(screen.getByText(/Current variance: 8.6%/i)).toBeTruthy()
  })
})
