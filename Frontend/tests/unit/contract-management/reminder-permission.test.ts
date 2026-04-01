import { describe, expect, it } from 'vitest'

import { canViewEvidence, canManageEvidence } from '../../../src/features/contract-management/services/permissionPolicy'
import { getProgressLegalReminders } from '../../../src/features/contract-management/services/riskMockService'

describe('reminder and permission policy', () => {
  it('case-related role can view evidence', () => {
    expect(canViewEvidence(true)).toBe(true)
  })

  it('non-case-related role cannot view evidence', () => {
    expect(canViewEvidence(false)).toBe(false)
  })

  it('uploader can manage their own evidence', () => {
    expect(canManageEvidence('user-a', 'user-a', 'owner-x')).toBe(true)
  })

  it('owner can manage any evidence', () => {
    expect(canManageEvidence('owner-x', 'user-a', 'owner-x')).toBe(true)
  })

  it('unrelated user cannot manage evidence', () => {
    expect(canManageEvidence('user-b', 'user-a', 'owner-x')).toBe(false)
  })

  it('returns reminders for a case', async () => {
    const result = await getProgressLegalReminders('case-hk-001')
    expect(Array.isArray(result.reminders)).toBe(true)
  })

  it('each reminder has required fields', async () => {
    const result = await getProgressLegalReminders('case-hk-001')
    if (result.reminders.length > 0) {
      const reminder = result.reminders[0]
      expect(reminder).toHaveProperty('reminderId')
      expect(reminder).toHaveProperty('triggerType')
      expect(reminder).toHaveProperty('thresholdDays')
      expect(reminder).toHaveProperty('severity')
      expect(reminder).toHaveProperty('message')
    }
  })
})
