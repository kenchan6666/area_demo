import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ContractManagementPage } from '../../../src/features/contract-management/ContractManagementPage'

vi.mock('../../../src/app/store', () => ({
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

describe('ContractManagementPage signing flow', () => {
  it('blocks sign flow until payment risk is acknowledged', async () => {
    render(<ContractManagementPage />)

    await waitFor(() => expect(screen.getByTestId('contract-management-page')).toBeInTheDocument())
    await waitFor(() => expect(screen.getByText('關鍵條款已齊備，可進入簽署流程。')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: '以 owner 身分簽署' }))

    expect(screen.getByTestId('payment-risk-ack-modal')).toBeInTheDocument()
  })
})