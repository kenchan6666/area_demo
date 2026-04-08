import React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { AppProviders } from '../../../src/app/providers'
import { AppRoutes } from '../../../src/routes'

describe('acceptance route entry', () => {
  it('renders acceptance center page on /acceptance', async () => {
    window.history.pushState({}, 'Acceptance', '/acceptance')

    render(
      <AppProviders>
        <AppRoutes />
      </AppProviders>,
    )

    expect(await screen.findByTestId('acceptance-center-page')).toBeInTheDocument()
  })
})
