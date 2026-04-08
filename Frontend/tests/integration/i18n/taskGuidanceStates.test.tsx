import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { AppRoutes } from '../../../src/routes'
import { SessionPolicyProvider } from '../../../src/services/sessionPolicy'

function renderWithRoute(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <SessionPolicyProvider>
        <StoreProvider>
          <AppRoutes />
        </StoreProvider>
      </SessionPolicyProvider>
    </MemoryRouter>,
  )
}

describe('localized task guidance states', () => {
  it('shows localized workflow guidance in the progress route after switching language from the top nav', async () => {
    renderWithRoute('/dashboard')

    fireEvent.change(await screen.findByTestId('locale-selector'), { target: { value: 'en' } })
    fireEvent.click(screen.getByRole('link', { name: 'Progress Tracking' }))

    expect(await screen.findByRole('heading', { name: 'Construction Log Instructions' })).toBeInTheDocument()
    expect(screen.getByText('Submit at least one check-in before 18:00 each day.')).toBeInTheDocument()
  })

  it('shows localized quick-tool workflow text when opened from the dashboard', async () => {
    renderWithRoute('/dashboard?locale=en')

    fireEvent.click(await screen.findByRole('button', { name: 'AI Acceptance' }))

    expect(screen.getByTestId('quick-tool-action-panel')).toBeInTheDocument()
    expect(screen.getByText('Current project: proj-hk-001')).toBeInTheDocument()
    expect(screen.getByText('This quick action starts the relevant workflow without leaving the current entry page.')).toBeInTheDocument()
  })
})
