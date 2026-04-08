import type { NotificationPreferenceSet, SecurityPreferenceSet, TrustBadgeState } from '../types/profileCenter.types'

const now = '2026-04-04T10:00:00.000Z'

export const trustBadgeStatesFixture: TrustBadgeState[] = [
  {
    id: 'trust-badge-001',
    userProfileId: 'user-profile-001',
    badgeLevel: 'basic',
    visibilityStatus: 'visible',
    eligibilityStatus: 'eligible',
    eligibilityReasons: ['profile-above-70'],
    overrideStatus: 'none',
    overrideRequestId: null,
    updatedAt: now,
  },
]

export const securityPreferencesFixture: SecurityPreferenceSet[] = [
  {
    id: 'security-pref-001',
    userProfileId: 'user-profile-001',
    mfaEnabled: true,
    loginAlertEnabled: true,
    deviceTrustEnabled: false,
    sessionTimeoutMinutes: 15,
    highRiskAlertRequired: true,
    updatedAt: now,
  },
]

export const notificationPreferencesFixture: NotificationPreferenceSet[] = [
  {
    id: 'notification-pref-001',
    userProfileId: 'user-profile-001',
    channels: [
      { channel: 'email', enabled: true },
      { channel: 'sms', enabled: true },
      { channel: 'push', enabled: false },
      { channel: 'in_app', enabled: true },
    ],
    categoryPreferences: [
      { category: 'security', enabled: true },
      { category: 'compliance', enabled: true },
      { category: 'profile', enabled: true },
      { category: 'marketing', enabled: false },
      { category: 'operations', enabled: true },
    ],
    mandatoryCategories: ['security', 'compliance'],
    updatedAt: now,
  },
]