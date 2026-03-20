import { describe, expect, it } from 'vitest'

import { getVisibilityRules, resolveVisibilityBehavior } from '../../../../src/features/access-control/visibilityMatrix'

describe('visibilityMatrix', () => {
  it('exposes baseline visibility rules', () => {
    const rules = getVisibilityRules()
    expect(rules.length).toBeGreaterThan(0)
    expect(rules.some((rule) => rule.targetKey === '/dashboard')).toBe(true)
  })

  it('returns explicit red-risk contractor restrictions for quote actions', () => {
    const createQuoteBehavior = resolveVisibilityBehavior({
      roleType: 'contractor',
      scopeType: 'assigned_project',
      accountRiskState: 'red',
      verificationState: 'verified',
      targetType: 'action',
      targetKey: 'create_quote',
    })

    const acceptQuoteBehavior = resolveVisibilityBehavior({
      roleType: 'contractor',
      scopeType: 'assigned_project',
      accountRiskState: 'red',
      verificationState: 'verified',
      targetType: 'action',
      targetKey: 'accept_quote',
    })

    expect(createQuoteBehavior).toBe('hidden')
    expect(acceptQuoteBehavior).toBe('hidden')
  })

  it('returns disabled for contractor business-critical actions when verification is pending', () => {
    const behavior = resolveVisibilityBehavior({
      roleType: 'contractor',
      scopeType: 'assigned_project',
      accountRiskState: 'normal',
      verificationState: 'pending',
      targetType: 'action',
      targetKey: 'business_critical',
    })

    expect(behavior).toBe('disabled')
  })

  it('falls back to forbidden for unmapped targets', () => {
    const behavior = resolveVisibilityBehavior({
      roleType: 'owner',
      scopeType: 'assigned_project',
      accountRiskState: 'normal',
      verificationState: 'verified',
      targetType: 'route',
      targetKey: '/does-not-exist',
    })

    expect(behavior).toBe('forbidden')
  })
})
