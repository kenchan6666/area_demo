import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../../src/app/store'
import { OwnerDashboardPage } from '../../../../src/features/dashboard/OwnerDashboardPage'
import { SessionPolicyProvider } from '../../../../src/services/sessionPolicy'

describe('QuickToolsFlow', () => {
  it('rebinds quick-tool action context to active project', () => {
    render(
      <MemoryRouter>
        <SessionPolicyProvider>
          <StoreProvider>
            <OwnerDashboardPage />
          </StoreProvider>
        </SessionPolicyProvider>
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'AI驗收' }))
    expect(screen.getByText('目前項目: proj-hk-001')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '取消' }))
    fireEvent.change(screen.getByLabelText('Active Project:'), {
      target: { value: 'proj-hk-002' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'AI驗收' }))
    expect(screen.getByText('目前項目: proj-hk-002')).toBeInTheDocument()
  })
})
