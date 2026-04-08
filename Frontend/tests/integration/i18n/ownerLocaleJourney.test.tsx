import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { AppRoutes } from '../../../src/routes'
import { SessionPolicyProvider } from '../../../src/services/sessionPolicy'

function renderOwnerJourney(initialEntries: string[] = ['/dashboard']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <SessionPolicyProvider>
        <StoreProvider>
          <AppRoutes />
        </StoreProvider>
      </SessionPolicyProvider>
    </MemoryRouter>,
  )
}

describe('owner locale journey', () => {
  it('switches the owner-facing shell to English from the shared top nav', async () => {
    renderOwnerJourney()

    const localeSelector = await screen.findByTestId('locale-selector')
    fireEvent.change(localeSelector, { target: { value: 'en' } })

    expect(localeSelector).toHaveValue('en')
    expect(screen.getByRole('link', { name: 'Area Calculation' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Profile' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Core Workflow Shortcuts' })).toBeInTheDocument()
  })

  it('localizes owner dashboard quick tools in English', async () => {
    renderOwnerJourney(['/dashboard?locale=en'])

    expect(await screen.findByRole('button', { name: 'Floor Plan' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Evidence Export' })).toBeInTheDocument()
  })

  it('keeps the selected locale active after navigation to another owner route', async () => {
    renderOwnerJourney()

    const localeSelector = await screen.findByTestId('locale-selector')
    fireEvent.change(localeSelector, { target: { value: 'en' } })
    fireEvent.click(screen.getByRole('link', { name: 'Budget & Quotation' }))

    expect(await screen.findByRole('heading', { name: 'Budget Control Center' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Payments' })).toBeInTheDocument()
  })

  it('localizes area calculation and progress entry content in English', async () => {
    renderOwnerJourney()

    fireEvent.change(await screen.findByTestId('locale-selector'), { target: { value: 'en' } })
    fireEvent.click(screen.getByRole('link', { name: 'Area Calculation' }))

    expect(await screen.findByRole('heading', { name: 'Floor Plan Area Calculation' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start Analysis' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Progress Tracking' }))
    expect(await screen.findByRole('heading', { name: 'Hong Kong Home Renovation Progress Schedule' })).toBeInTheDocument()
    expect(screen.getByText('45-day, 15-task fixed template with daily check-ins, milestone acceptance, hybrid payments, and dual-track delay alerts.')).toBeInTheDocument()
  })
})
