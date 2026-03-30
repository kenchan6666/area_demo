import { describe, expect, it } from 'vitest'

import { evaluatePolicy } from '../../../src/features/access-control/policyEngine'

describe('lock state contract', () => {
  it('forbids owner protected action when risk is red', () => {
    const result = evaluatePolicy({
      roleType: 'owner',
      scopeType: 'assigned_project',
      riskState: 'red',
      verificationState: 'verified',
      targetType: 'action',
      targetKey: 'budget_lock',
    })

    expect(result).toBe('forbidden')
  })
})
