import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { ProfileCenterPage } from '../../../src/features/profile-center/ProfileCenterPage'
import { resetProfileCenterStore, selectPrimaryProfile } from '../../../src/features/profile-center/state/profileCenterStore'
import { updateUserProfile } from '../../../src/features/profile-center/services/profileMockService'

describe('profileEditingFlow', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_PROFILE_CENTER_USER_ID', 'user-profile-001')
    resetProfileCenterStore()
  })

  test('updates shared and role-specific data, then blocks stale save and handles deletion request', async () => {
    render(
      <StoreProvider>
        <ProfileCenterPage />
      </StoreProvider>,
    )

    expect(await screen.findByTestId('profile-center-page')).toBeInTheDocument()
    expect(screen.getByTestId('profile-overall-completeness')).toHaveTextContent('76%')
    expect(screen.getAllByText('property-manager:serviceHotline').length).toBeGreaterThan(0)

    fireEvent.change(screen.getByLabelText('Display Name'), {
      target: { value: 'Chan Ho Ming Updated' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Shared Profile' }))

    await screen.findByText(/Shared profile saved at/)
    expect(selectPrimaryProfile('user-profile-001').displayName).toBe('Chan Ho Ming Updated')

    fireEvent.click(screen.getByRole('tab', { name: 'property-manager' }))
    fireEvent.change(screen.getByLabelText('property-manager:serviceHotline'), {
      target: { value: '+85223334444' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Role Extension' }))

    await screen.findByText('Role extension saved. Missing fields: none')
    await waitFor(() => {
      expect(screen.getByTestId('profile-overall-completeness')).toHaveTextContent('100%')
    })

    await updateUserProfile('user-profile-001', {
      displayName: 'External Version Update',
      version: selectPrimaryProfile('user-profile-001').version,
    })

    fireEvent.change(screen.getByLabelText('Display Name'), {
      target: { value: 'Stale Save Attempt' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Shared Profile' }))

    await screen.findByRole('alert')
    expect(screen.getByRole('alert')).toHaveTextContent('profile_conflict_version_mismatch')

    fireEvent.click(screen.getByRole('button', { name: 'Request Account Deletion' }))

    await screen.findByText('Deletion requested. Records retained for 7 years.')
    await waitFor(() => {
      expect(screen.getByText('Account status: soft_deleted')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Request Account Deletion' })).toBeDisabled()
  })
})