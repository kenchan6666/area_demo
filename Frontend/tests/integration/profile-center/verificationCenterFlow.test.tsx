import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { VerificationCenterPage } from '../../../src/features/profile-center/VerificationCenterPage'
import { resetProfileCenterStore } from '../../../src/features/profile-center/state/profileCenterStore'

describe('verificationCenterFlow', () => {
  beforeEach(() => {
    resetProfileCenterStore()
  })

  test('submits verification, escalates overdue cases, and surfaces remediation guidance', async () => {
    render(
      <StoreProvider>
        <VerificationCenterPage />
      </StoreProvider>,
    )

    expect(await screen.findByTestId('verification-center-page')).toBeInTheDocument()
    expect(screen.getByTestId('verification-case-count')).toHaveTextContent(/開放案件: 1|Open cases: 1/)
    expect(screen.getByTestId('trust-badge-level')).toHaveTextContent('Level: basic')

    fireEvent.click(screen.getByRole('button', { name: /提交商業驗證|Submit Business Verification/ }))
    await screen.findByText(/Verification submitted with escalation due at/)
    await waitFor(() => {
      expect(screen.getByTestId('verification-case-count')).toHaveTextContent(/開放案件: 2|Open cases: 2/)
    })

    fireEvent.click(screen.getByRole('button', { name: /執行升級檢查|Run Escalation Sweep/ }))
    await screen.findByText('Escalated 1 verification case(s).')
    await waitFor(() => {
      expect(screen.getByLabelText('Verification checklist panel')).toHaveTextContent('identity: escalated')
    })

    fireEvent.click(screen.getByRole('button', { name: /標記需要重新提交|Mark Resubmission Required/ }))
    await screen.findByText('Verification case moved to resubmission required.')
    expect(screen.getByText(/需要補交最新地址證明或更新的佐證文件|Remediation required: renewed address proof or updated evidence\./)).toBeInTheDocument()
    expect(screen.getByTestId('trust-badge-level')).toHaveTextContent('Level: basic')
  })
})