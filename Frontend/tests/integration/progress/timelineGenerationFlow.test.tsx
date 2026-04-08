import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { ProgressTrackingPage } from '../../../src/features/progress/ProgressTrackingPage'

describe('timelineGenerationFlow', () => {
  it('generates timeline and renders gantt title', async () => {
    render(
      <StoreProvider>
        <ProgressTrackingPage />
      </StoreProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: '生成時間軸' }))

    expect(await screen.findByText(/香港家居裝修工程進度表/)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: /時間軸匯入 Payload/ })).toBeInTheDocument()
  })
})
