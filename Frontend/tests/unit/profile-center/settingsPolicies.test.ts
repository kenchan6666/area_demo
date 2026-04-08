import { beforeEach, describe, expect, test } from 'vitest'

import { notificationPreferencesFixture } from '../../../src/features/profile-center/mock/trust.fixture'
import { ensureMandatoryNotificationCategories } from '../../../src/features/profile-center/services/policyGuards'
import { assertMandatoryCategoriesEnabled } from '../../../src/features/profile-center/services/settingsMockService'
import { resetProfileCenterStore } from '../../../src/features/profile-center/state/profileCenterStore'

describe('settings policies', () => {
  beforeEach(() => {
    resetProfileCenterStore()
  })

  test('mandatory notification categories are forced back on', () => {
    const result = ensureMandatoryNotificationCategories({
      ...notificationPreferencesFixture[0],
      categoryPreferences: notificationPreferencesFixture[0].categoryPreferences.map((item) =>
        item.category === 'security' ? { ...item, enabled: false } : item,
      ),
    })

    expect(result.categoryPreferences.find((item) => item.category === 'security')?.enabled).toBe(true)
  })

  test('assertion rejects disabled mandatory categories', () => {
    expect(() =>
      assertMandatoryCategoriesEnabled({
        ...notificationPreferencesFixture[0],
        categoryPreferences: notificationPreferencesFixture[0].categoryPreferences.map((item) =>
          item.category === 'compliance' ? { ...item, enabled: false } : item,
        ),
      }),
    ).toThrow('mandatory_notification_category_enforced')
  })
})