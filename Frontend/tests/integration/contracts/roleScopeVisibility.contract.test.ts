import { describe, expect, it } from 'vitest'

import type { RoleType, ScopeType } from '../../../src/types/domain'
import { evaluatePolicy } from '../../../src/features/access-control/policyEngine'

const roles: RoleType[] = ['owner', 'contractor', 'cs_lawyer', 'admin']
const scopes: ScopeType[] = ['assigned_project', 'organization', 'regional', 'platform']

describe('role/scope visibility contract', () => {
  it('enforces admin governance route only for admin with org/regional/platform scope', () => {
    roles.forEach((roleType) => {
      scopes.forEach((scopeType) => {
        const behavior = evaluatePolicy({
          roleType,
          scopeType,
          riskState: 'normal',
          verificationState: 'verified',
          targetType: 'route',
          targetKey: '/admin/governance',
        })

        if (roleType === 'admin' && scopeType !== 'assigned_project') {
          expect(behavior).toBe('visible')
        } else {
          expect(behavior).toBe('forbidden')
        }
      })
    })
  })

  it('enforces contractor profile route for contractor assigned_project scope only', () => {
    roles.forEach((roleType) => {
      scopes.forEach((scopeType) => {
        const behavior = evaluatePolicy({
          roleType,
          scopeType,
          riskState: 'normal',
          verificationState: 'verified',
          targetType: 'route',
          targetKey: '/contractor/profile',
        })

        if (roleType === 'contractor' && scopeType === 'assigned_project') {
          expect(behavior).toBe('visible')
        } else {
          expect(behavior).toBe('forbidden')
        }
      })
    })
  })

  it('forbids owner deep links to hidden contractor credit management route across scopes', () => {
    scopes.forEach((scopeType) => {
      const behavior = evaluatePolicy({
        roleType: 'owner',
        scopeType,
        riskState: 'normal',
        verificationState: 'verified',
        targetType: 'route',
        targetKey: '/contractor-credit-management',
      })

      expect(behavior).toBe('forbidden')
    })
  })
})
