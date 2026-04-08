import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { ProgressTrackingPage } from '../../../src/features/progress/ProgressTrackingPage'

describe('checkInAcceptanceFlow', () => {
  it('submits check-in and shows milestones/payment', async () => {
    render(
      <StoreProvider>
        <ProgressTrackingPage />
      </StoreProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: '生成時間軸' }))
    await screen.findByRole('heading', { name: '混合付款摘要' })

    fireEvent.click(screen.getByRole('button', { name: '提交打卡' }))

    expect(await screen.findByRole('heading', { name: '混合付款摘要' })).toBeInTheDocument()
    expect(await screen.findByText(/打卡紀錄/)).toBeInTheDocument()
  })
})
