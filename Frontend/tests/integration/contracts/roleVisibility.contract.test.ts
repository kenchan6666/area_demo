import { describe, expect, it } from 'vitest'

import { resolveVisibilityBehavior } from '../../../src/features/access-control/visibilityMatrix'

describe('role visibility contract', () => {
  it('supports visible dashboard route for owner', () => {
    expect(
      resolveVisibilityBehavior({
        roleType: 'owner',
        scopeType: 'assigned_project',
        accountRiskState: 'normal',
        verificationState: 'verified',
        targetType: 'route',
        targetKey: '/dashboard',
      }),
    ).toBe('visible')
  })

  it('hides contractor credit management navigation for owner personal scope', () => {
    expect(
      resolveVisibilityBehavior({
        roleType: 'owner',
        scopeType: 'assigned_project',
        accountRiskState: 'normal',
        verificationState: 'verified',
        targetType: 'route',
        targetKey: '/contractor-credit-management',
      }),
    ).toBe('hidden')
  })

  it('enforces hidden admin governance route for contractor', () => {
    expect(
      resolveVisibilityBehavior({
        roleType: 'contractor',
        scopeType: 'assigned_project',
        accountRiskState: 'normal',
        verificationState: 'verified',
        targetType: 'route',
        targetKey: '/admin/governance',
      }),
    ).toBe('hidden')
  })

  it('enforces visible admin governance route for admin in organization scope', () => {
    expect(
      resolveVisibilityBehavior({
        roleType: 'admin',
        scopeType: 'organization',
        accountRiskState: 'normal',
        verificationState: 'verified',
        targetType: 'route',
        targetKey: '/admin/governance',
      }),
    ).toBe('visible')
  })

  it('defaults to forbidden for unknown route target', () => {
    expect(
      resolveVisibilityBehavior({
        roleType: 'cs_lawyer',
        scopeType: 'assigned_project',
        accountRiskState: 'normal',
        verificationState: 'verified',
        targetType: 'route',
        targetKey: '/unknown',
      }),
    ).toBe('forbidden')
  })
})
