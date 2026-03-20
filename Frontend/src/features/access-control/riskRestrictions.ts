import type { RiskState, RoleType, VisibilityBehavior } from '../../types/domain'

type RiskRestrictionInput = {
  roleType: RoleType
  riskState: RiskState
  targetType: 'route' | 'module' | 'action' | 'field'
  targetKey: string
}

export function resolveRiskRestriction(input: RiskRestrictionInput): VisibilityBehavior | null {
  if (input.roleType !== 'contractor' || input.riskState !== 'red') {
    return null
  }

  if (input.targetType !== 'action') {
    return null
  }

  if (input.targetKey === 'create_quote' || input.targetKey === 'accept_quote') {
    return 'hidden'
  }

  return null
}
