import type {
  RoleType,
  RoleVisibilityRule,
  RiskState,
  ScopeType,
  VerificationState,
  VisibilityBehavior,
} from '../../types/domain'

export type VisibilityResolutionInput = {
  roleType: RoleType
  scopeType: ScopeType
  accountRiskState: RiskState
  verificationState: VerificationState
  targetType: RoleVisibilityRule['targetType']
  targetKey: string
}

const visibilityRules: RoleVisibilityRule[] = [
  {
    id: 'owner-dashboard-visible',
    roleType: 'owner',
    accountRiskState: 'normal',
    verificationState: 'verified',
    scopeType: 'assigned_project',
    targetType: 'route',
    targetKey: '/dashboard',
    behavior: 'visible',
  },
  {
    id: 'owner-budget-visible',
    roleType: 'owner',
    accountRiskState: 'normal',
    verificationState: 'verified',
    scopeType: 'assigned_project',
    targetType: 'route',
    targetKey: '/budget',
    behavior: 'visible',
  },
  {
    id: 'owner-progress-visible',
    roleType: 'owner',
    accountRiskState: 'normal',
    verificationState: 'verified',
    scopeType: 'assigned_project',
    targetType: 'route',
    targetKey: '/progress',
    behavior: 'visible',
  },
  {
    id: 'owner-credit-management-hidden',
    roleType: 'owner',
    accountRiskState: 'normal',
    verificationState: 'verified',
    scopeType: 'assigned_project',
    targetType: 'route',
    targetKey: '/contractor-credit-management',
    behavior: 'hidden',
    reasonCode: 'OWNER_PERSONAL_SCOPE',
  },
  {
    id: 'contractor-governance-hidden',
    roleType: 'contractor',
    accountRiskState: 'normal',
    verificationState: 'verified',
    scopeType: 'assigned_project',
    targetType: 'route',
    targetKey: '/admin/governance',
    behavior: 'hidden',
    reasonCode: 'ADMIN_ONLY_SCOPE',
  },
  {
    id: 'admin-governance-visible',
    roleType: 'admin',
    accountRiskState: 'normal',
    verificationState: 'verified',
    scopeType: 'organization',
    targetType: 'route',
    targetKey: '/admin/governance',
    behavior: 'visible',
  },
  {
    id: 'contractor-red-risk-create-quote-hidden',
    roleType: 'contractor',
    accountRiskState: 'red',
    verificationState: 'verified',
    scopeType: 'assigned_project',
    targetType: 'action',
    targetKey: 'create_quote',
    behavior: 'hidden',
    reasonCode: 'RED_RISK_RESTRICTION',
  },
  {
    id: 'contractor-red-risk-accept-quote-hidden',
    roleType: 'contractor',
    accountRiskState: 'red',
    verificationState: 'verified',
    scopeType: 'assigned_project',
    targetType: 'action',
    targetKey: 'accept_quote',
    behavior: 'hidden',
    reasonCode: 'RED_RISK_RESTRICTION',
  },
  {
    id: 'contractor-pending-verification-action-disabled',
    roleType: 'contractor',
    accountRiskState: 'normal',
    verificationState: 'pending',
    scopeType: 'assigned_project',
    targetType: 'action',
    targetKey: 'business_critical',
    behavior: 'disabled',
    reasonCode: 'VERIFICATION_PENDING',
  },
]

export function getVisibilityRules() {
  return visibilityRules
}

export function resolveVisibilityBehavior(input: VisibilityResolutionInput): VisibilityBehavior {
  const exactMatch = visibilityRules.find(
    (rule) =>
      rule.roleType === input.roleType &&
      rule.scopeType === input.scopeType &&
      rule.accountRiskState === input.accountRiskState &&
      rule.verificationState === input.verificationState &&
      rule.targetType === input.targetType &&
      rule.targetKey === input.targetKey,
  )

  if (exactMatch) {
    return exactMatch.behavior
  }

  if (input.targetType === 'route' && input.targetKey === '/dashboard') {
    return 'visible'
  }

  if (
    input.roleType === 'owner' &&
    input.targetType === 'route' &&
    ['/area-calculation', '/renovation-selection', '/budget', '/history', '/progress', '/contracts', '/acceptance', '/payments', '/evidence', '/profile'].includes(
      input.targetKey,
    )
  ) {
    return 'visible'
  }

  if (input.roleType === 'admin' && input.targetType === 'route' && input.targetKey === '/admin/governance') {
    return 'visible'
  }

  return 'forbidden'
}
