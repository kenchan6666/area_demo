import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { ProgressTrackingPage } from '../../../src/features/progress/ProgressTrackingPage'

describe('alertDelayFlow', () => {
  it('shows alerts and allows delay reporting', async () => {
    render(
      <StoreProvider>
        <ProgressTrackingPage />
      </StoreProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: '生成時間軸' }))
    await screen.findByRole('heading', { name: '停滯預警' })

    fireEvent.click(screen.getByRole('button', { name: '提交報備' }))

    expect(await screen.findByText(/延誤報備狀態/)).toBeInTheDocument()
    const pendingStatuses = await screen.findAllByText(/pending/)
    expect(pendingStatuses.length).toBeGreaterThan(0)
  })
})
