import type {
  RiskState,
  RoleType,
  ScopeType,
  VerificationState,
  VisibilityBehavior,
} from '../../types/domain'
import { evaluatePolicy } from './policyEngine'

type ActionResolutionInput = {
  roleType: RoleType
  scopeType: ScopeType
  riskState: RiskState
  verificationState: VerificationState
  actionKey: string
}

export function resolveActionState(input: ActionResolutionInput): VisibilityBehavior {
  if (input.roleType === 'contractor' && input.actionKey === 'budget_edit') {
    return 'read_only'
  }

  return evaluatePolicy({
    roleType: input.roleType,
    scopeType: input.scopeType,
    riskState: input.riskState,
    verificationState: input.verificationState,
    targetType: 'action',
    targetKey: input.actionKey,
  })
}

export function isActionAllowed(behavior: VisibilityBehavior) {
  return behavior === 'visible' || behavior === 'read_only'
}
