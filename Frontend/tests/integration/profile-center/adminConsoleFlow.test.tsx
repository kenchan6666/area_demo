import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'

import { AdminProfileConsolePage } from '../../../src/features/profile-center/AdminProfileConsolePage'
import { resetAdminOverrideState } from '../../../src/features/profile-center/services/adminMockService'
import { resetProfileCenterStore, selectAuditEvents, selectPrimaryProfile, selectTrustBadgeState } from '../../../src/features/profile-center/state/profileCenterStore'

describe('adminConsoleFlow', () => {
  beforeEach(() => {
    resetProfileCenterStore()
    resetAdminOverrideState()
  })

  test('searches users, applies trust override, changes status, and records notes', async () => {
    render(<AdminProfileConsolePage />)

    expect(screen.getByTestId('admin-profile-console-page')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Admin User Search'), {
      target: { value: 'Chan' },
    })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Chan Ho Ming' })).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Request Trust Override' }))
    await screen.findByText('Trust override requested.')

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Trust Override' }))
    await screen.findByText('Trust override confirmed.')
    expect(selectTrustBadgeState('user-profile-001').overrideStatus).toBe('applied')

    fireEvent.click(screen.getByRole('button', { name: 'Suspend Selected User' }))
    await screen.findByText('Selected user suspended.')
    expect(selectPrimaryProfile('user-profile-001').profileStatus).toBe('suspended')

    fireEvent.change(screen.getByLabelText('Admin Note'), {
      target: { value: 'Escalated to manual follow-up.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add Case Note' }))
    await screen.findByText('Admin note added.')
    expect(selectAuditEvents().some((item) => item.actionType === 'admin_case_upserted')).toBe(true)
    expect(screen.getByLabelText('Admin audit timeline')).toHaveTextContent('trust_override_confirmed')
  })
})