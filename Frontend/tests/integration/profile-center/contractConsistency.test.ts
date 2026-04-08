import { describe, expect, test } from 'vitest'

import {
  profileCenterContractConfig,
  profileCenterErrorCodes,
  profileCenterRouteGroups,
} from '../../../src/features/profile-center/services/contracts'

describe('profile-center contract configuration', () => {
  test('exposes all planned route groups', () => {
    expect(profileCenterRouteGroups).toContain('profile')
    expect(profileCenterRouteGroups).toContain('verification')
    expect(profileCenterRouteGroups).toContain('admin-audit')
    expect(profileCenterRouteGroups).toContain('admin-cases')
  })

  test('keeps clarified policy thresholds in contract config', () => {
    expect(profileCenterContractConfig.basePath).toBe('/api/v1')
    expect(profileCenterContractConfig.escalationHours).toBe(72)
    expect(profileCenterContractConfig.retentionYears).toBe(7)
  })

  test('publishes required error codes for guarded flows', () => {
    expect(profileCenterErrorCodes.profileConflictVersionMismatch).toBe('profile_conflict_version_mismatch')
    expect(profileCenterErrorCodes.trustOverrideSelfConfirmationBlocked).toBe(
      'trust_override_self_confirmation_blocked',
    )
    expect(profileCenterContractConfig.requiredErrorCodes).toContain('mandatory_notification_category_enforced')
  })
})