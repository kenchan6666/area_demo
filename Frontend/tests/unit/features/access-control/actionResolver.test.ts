import { describe, expect, it } from 'vitest'

import { resolveActionState } from '../../../../src/features/access-control/actionResolver'

describe('actionResolver', () => {
  it('hides contractor quote actions when account is red-risk', () => {
    const createQuote = resolveActionState({
      roleType: 'contractor',
      scopeType: 'assigned_project',
      riskState: 'red',
      verificationState: 'verified',
      actionKey: 'create_quote',
    })

    const acceptQuote = resolveActionState({
      roleType: 'contractor',
      scopeType: 'assigned_project',
      riskState: 'red',
      verificationState: 'verified',
      actionKey: 'accept_quote',
    })

    expect(createQuote).toBe('hidden')
    expect(acceptQuote).toBe('hidden')
  })

  it('disables contractor business-critical actions while verification is pending', () => {
    const behavior = resolveActionState({
      roleType: 'contractor',
      scopeType: 'assigned_project',
      riskState: 'normal',
      verificationState: 'pending',
      actionKey: 'business_critical',
    })

    expect(behavior).toBe('disabled')
  })

  it('returns read_only for contractor budget editing action', () => {
    const behavior = resolveActionState({
      roleType: 'contractor',
      scopeType: 'assigned_project',
      riskState: 'normal',
      verificationState: 'verified',
      actionKey: 'budget_edit',
    })

    expect(behavior).toBe('read_only')
  })
})
