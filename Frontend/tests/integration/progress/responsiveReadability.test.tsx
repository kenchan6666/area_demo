import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { ProgressTrackingPage } from '../../../src/features/progress/ProgressTrackingPage'

describe('responsiveReadability', () => {
  it('renders key sections for mobile/desktop readability baseline', () => {
    render(
      <StoreProvider>
        <ProgressTrackingPage />
      </StoreProvider>,
    )

    expect(screen.getByText('香港家居裝修工程進度表')).toBeInTheDocument()
    expect(screen.getByText('施工日誌填寫指引')).toBeInTheDocument()
  })
})
