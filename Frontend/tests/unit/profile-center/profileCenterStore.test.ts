import { beforeEach, describe, expect, test } from 'vitest'

import {
  isStaleVersion,
  nextRecordVersion,
  resetProfileCenterStore,
  selectMissingItems,
  selectOverallCompleteness,
  selectRoleExtensions,
} from '../../../src/features/profile-center/state/profileCenterStore'

describe('profileCenterStore', () => {
  beforeEach(() => {
    resetProfileCenterStore()
  })

  test('computes overall completeness from shared and role data', () => {
    expect(selectOverallCompleteness('user-profile-001')).toBe(76)
  })

  test('surfaces missing required role fields', () => {
    expect(selectMissingItems('user-profile-001')).toContain('property-manager:serviceHotline')
    expect(selectRoleExtensions('user-profile-001')).toHaveLength(2)
  })

  test('exposes optimistic version helpers', () => {
    expect(nextRecordVersion(3)).toBe(4)
    expect(isStaleVersion(3, 2)).toBe(true)
    expect(isStaleVersion(3, 3)).toBe(false)
  })
})