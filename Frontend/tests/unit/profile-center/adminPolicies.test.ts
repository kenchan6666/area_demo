import { beforeEach, describe, expect, test } from 'vitest'

import { ensureAdminPermission, ensureDistinctTrustOverrideApprover } from '../../../src/features/profile-center/services/policyGuards'
import { confirmTrustBadgeOverride, requestTrustBadgeOverride, resetAdminOverrideState } from '../../../src/features/profile-center/services/adminMockService'
import { resetProfileCenterStore } from '../../../src/features/profile-center/state/profileCenterStore'

describe('admin policies', () => {
  beforeEach(() => {
    resetProfileCenterStore()
    resetAdminOverrideState()
  })

  test('blocks self-confirmation for trust overrides', async () => {
    const request = await requestTrustBadgeOverride('user-profile-001', 'compliance-admin-001', 'compliance_admin', {
      targetBadgeLevel: 'verified',
      reason: 'manual review completed',
    })

    await expect(
      confirmTrustBadgeOverride(request.overrideRequestId, 'compliance-admin-001', 'operations_admin'),
    ).rejects.toThrow('trust_override_self_confirmation_blocked')
  })

  test('requires privileged admin role for account actions', () => {
    expect(() => ensureAdminPermission('support-agent')).toThrow('account_action_permission_denied')
    expect(() => ensureAdminPermission('operations_admin')).not.toThrow()
  })

  test('policy guard detects duplicate trust approvers', () => {
    expect(() => ensureDistinctTrustOverrideApprover('admin-001', 'admin-001')).toThrow(
      'trust_override_self_confirmation_blocked',
    )
  })
})