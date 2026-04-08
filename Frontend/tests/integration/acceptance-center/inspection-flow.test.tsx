import React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'

import { StoreProvider } from '../../../src/app/store'
import { InspectionPage } from '../../../src/features/acceptance-center/InspectionPage'

describe('inspection flow', () => {
  it('renders checklist and defect form', async () => {
    render(
      <StoreProvider>
        <InspectionPage />
      </StoreProvider>,
    )

    expect(await screen.findByTestId('checklist-matrix')).toBeInTheDocument()
    expect(screen.getByTestId('defect-create-form')).toBeInTheDocument()
  })
})
