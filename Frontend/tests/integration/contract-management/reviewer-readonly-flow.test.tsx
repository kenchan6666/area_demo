import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ContractManagementPage } from '../../../src/features/contract-management/ContractManagementPage'

vi.mock('../../../src/app/store', () => ({
  useUiStore: vi.fn(() => ({
    runtimeState: {
      roleType: 'legal',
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

describe('reviewer read-only flow', () => {
  it('shows reviewer mode banner for legal role', async () => {
    render(<ContractManagementPage />)

    await waitFor(() => expect(screen.getByTestId('reviewer-mode-banner')).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /保存草稿/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /以 owner 身分簽署/i })).not.toBeInTheDocument()
  })

  it('shows reviewer summary panel', async () => {
    render(<ContractManagementPage />)

    await waitFor(() => expect(screen.getByTestId('reviewer-summary-panel')).toBeInTheDocument())
  })
})
