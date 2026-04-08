import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { StoreProvider } from '../../../src/app/store'
import { ProfileCenterPage } from '../../../src/features/profile-center/ProfileCenterPage'
import { resetProfileCenterStore, selectAuditEvents, selectNotificationPreferences, selectSecurityPreferences } from '../../../src/features/profile-center/state/profileCenterStore'

describe('settingsFlow', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_PROFILE_CENTER_USER_ID', 'user-profile-001')
    resetProfileCenterStore()
  })

  test('updates security and notification preferences and preserves mandatory categories', async () => {
    render(
      <StoreProvider>
        <ProfileCenterPage />
      </StoreProvider>,
    )

    expect(await screen.findByTestId('profile-center-page')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Enable Trusted Devices'))
    fireEvent.change(screen.getByLabelText('Session Timeout Minutes'), {
      target: { value: '45' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save Security Settings' }))

    await screen.findByText(/Security settings saved with audit/)
    expect(selectSecurityPreferences('user-profile-001').deviceTrustEnabled).toBe(true)
    expect(selectSecurityPreferences('user-profile-001').sessionTimeoutMinutes).toBe(45)

    fireEvent.click(screen.getByLabelText('Category security'))
    fireEvent.click(screen.getByLabelText('Category marketing'))
    fireEvent.click(screen.getByRole('button', { name: 'Save Notification Preferences' }))

    await screen.findByText(/Notification preferences saved. Security enabled: true/)
    await waitFor(() => {
      expect(selectNotificationPreferences('user-profile-001').categoryPreferences.find((item) => item.category === 'security')?.enabled).toBe(true)
    })
    expect(selectNotificationPreferences('user-profile-001').categoryPreferences.find((item) => item.category === 'marketing')?.enabled).toBe(true)
    expect(selectAuditEvents().some((item) => item.actionType === 'security_preferences_updated')).toBe(true)
    expect(selectAuditEvents().some((item) => item.actionType === 'notification_preferences_updated')).toBe(true)
  })
})