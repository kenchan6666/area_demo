import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { QuickToolsBar } from '../../../../src/features/dashboard/components/QuickToolsBar'

vi.mock('../../../../src/app/store', () => ({
  useUiStore: vi.fn(() => ({
    runtimeState: {
      roleType: 'owner',
      scopeType: 'assigned_project',
      riskState: 'normal',
      verificationState: 'verified',
      viewportMode: 'desktop',
      locale: 'zh-HK',
      activeProjectId: 'proj-hk-001',
      chatbotStatus: 'healthy',
    },
  })),
}))

describe('QuickToolsBar', () => {
  it('renders all five quick-tool entries', () => {
    render(
      <MemoryRouter>
        <QuickToolsBar isBudgetLocked={false} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: '平面圖' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '預算鎖' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'AI驗收' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '合同生成' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '證據導出' })).toBeTruthy()
  })

  it('disables budget-lock action when budget is locked', () => {
    render(
      <MemoryRouter>
        <QuickToolsBar isBudgetLocked />
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: '預算鎖' }).hasAttribute('disabled')).toBe(true)
  })

  it('opens action panel with project-bound context on click', () => {
    render(
      <MemoryRouter>
        <QuickToolsBar isBudgetLocked={false} />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'AI驗收' }))
    expect(screen.getByTestId('quick-tool-action-panel')).toBeTruthy()
    expect(screen.getByText('目前項目: proj-hk-001')).toBeTruthy()
  })
})
