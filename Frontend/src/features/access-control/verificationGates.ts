import type { RoleType, VerificationState, VisibilityBehavior } from '../../types/domain'

type VerificationGateInput = {
  roleType: RoleType
  verificationState: VerificationState
  targetType: 'route' | 'module' | 'action' | 'field'
  targetKey: string
}

export function resolveVerificationGate(input: VerificationGateInput): VisibilityBehavior | null {
  if (input.roleType !== 'contractor' || input.verificationState !== 'pending') {
    return null
  }

  if (input.targetType !== 'action') {
    return null
  }

  if (input.targetKey === 'business_critical') {
    return 'disabled'
  }

  return null
}
