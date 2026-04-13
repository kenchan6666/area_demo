import type {
  RiskState,
  RoleType,
  ScopeType,
  SupportedLocale,
  VerificationState,
  VisibilityBehavior,
} from '../../types/domain'
import { resolveMessage } from '../../i18n/messages'
import { resolveVisibilityBehavior } from './visibilityMatrix'
import { contractorPortalConfig } from './contractorPortalConfig'
import { adminPortalConfig } from './adminPortalConfig'
import { resolveRiskRestriction } from './riskRestrictions'
import { resolveVerificationGate } from './verificationGates'

export type PolicyInput = {
  roleType: RoleType
  scopeType: ScopeType
  riskState: RiskState
  verificationState: VerificationState
  targetType: 'route' | 'module' | 'action' | 'field'
  targetKey: string
}

export type NavigationItem = {
  label: string
  targetKey: string
  behavior: VisibilityBehavior
}

const ownerRoutes = [
  { targetKey: '/dashboard' },
  { targetKey: '/area-calculation' },
  { targetKey: '/renovation-selection' },
  { targetKey: '/budget' },
  { targetKey: '/history' },
  { targetKey: '/progress' },
  { targetKey: '/contracts' },
  { targetKey: '/acceptance' },
  { targetKey: '/payments' },
  { targetKey: '/evidence' },
  { targetKey: '/profile' },
]

const ownerHiddenRoutes = ['/contractor-credit-management']

function resolveOwnerRouteLabel(targetKey: string, locale: SupportedLocale) {
  switch (targetKey) {
    case '/dashboard':
      return resolveMessage('topNavProjects', locale, 'ui')
    case '/area-calculation':
      return resolveMessage('sideNavAreaCalc', locale, 'ui')
    case '/renovation-selection':
      return resolveMessage('sideNavRenovationSelect', locale, 'ui')
    case '/budget':
      return resolveMessage('sideNavBudget', locale, 'ui')
    case '/history':
      return resolveMessage('sideNavHistory', locale, 'ui')
    case '/progress':
      return resolveMessage('sideNavProgress', locale, 'ui')
    case '/contracts':
      return resolveMessage('sideNavContracts', locale, 'ui')
    case '/acceptance':
      return resolveMessage('sideNavAcceptance', locale, 'ui')
    case '/payments':
      return resolveMessage('sideNavPayments', locale, 'ui')
    case '/evidence':
      return resolveMessage('sideNavEvidence', locale, 'ui')
    case '/profile':
      return resolveMessage('sideNavProfile', locale, 'ui')
    default:
      return targetKey
  }
}

function resolveRouteScopeBehavior(input: PolicyInput): VisibilityBehavior | null {
  if (input.targetType !== 'route') {
    return null
  }

  if (input.targetKey.startsWith('/admin')) {
    if (input.roleType !== 'admin') {
      return 'forbidden'
    }

    const route = adminPortalConfig.find((item) => item.targetKey === input.targetKey)
    if (!route) {
      return 'forbidden'
    }

    return route.allowedScopes.includes(input.scopeType) ? 'visible' : 'forbidden'
  }

  if (input.targetKey.startsWith('/contractor')) {
    if (input.roleType !== 'contractor') {
      return 'forbidden'
    }

    const route = contractorPortalConfig.find((item) => item.targetKey === input.targetKey)
    if (!route) {
      return 'forbidden'
    }

    return route.allowedScopes.includes(input.scopeType) ? 'visible' : 'forbidden'
  }

  if (input.roleType === 'owner' && ownerHiddenRoutes.includes(input.targetKey)) {
    return 'forbidden'
  }

  if (input.targetKey === '/evidence') {
    // Evidence is accessible to all authenticated roles; cs_lawyer gets read_only
    return input.roleType === 'cs_lawyer' ? 'read_only' : 'visible'
  }

  if (input.roleType === 'owner' && ownerRoutes.some((route) => route.targetKey === input.targetKey)) {
    return 'visible'
  }

  return null
}

export function evaluatePolicy(input: PolicyInput): VisibilityBehavior {
  const riskRestricted = resolveRiskRestriction({
    roleType: input.roleType,
    riskState: input.riskState,
    targetType: input.targetType,
    targetKey: input.targetKey,
  })
  if (riskRestricted) {
    return riskRestricted
  }

  const verificationGated = resolveVerificationGate({
    roleType: input.roleType,
    verificationState: input.verificationState,
    targetType: input.targetType,
    targetKey: input.targetKey,
  })
  if (verificationGated) {
    return verificationGated
  }

  const routeScopeBehavior = resolveRouteScopeBehavior(input)
  if (routeScopeBehavior) {
    return routeScopeBehavior
  }

  return resolveVisibilityBehavior({
    roleType: input.roleType,
    scopeType: input.scopeType,
    accountRiskState: input.riskState,
    verificationState: input.verificationState,
    targetType: input.targetType,
    targetKey: input.targetKey,
  })
}

export function buildNavigationModel(runtime: {
  roleType: RoleType
  scopeType: ScopeType
  riskState: RiskState
  verificationState: VerificationState
  locale: SupportedLocale
}): NavigationItem[] {
  const candidateRoutes =
    runtime.roleType === 'owner'
      ? ownerRoutes.map((route) => ({
          label: resolveOwnerRouteLabel(route.targetKey, runtime.locale),
          targetKey: route.targetKey,
        }))
      : runtime.roleType === 'contractor'
        ? contractorPortalConfig.map((item) => ({ label: item.label, targetKey: item.targetKey }))
        : runtime.roleType === 'admin'
          ? adminPortalConfig.map((item) => ({ label: item.label, targetKey: item.targetKey }))
          : [{ label: 'Dashboard', targetKey: '/dashboard' }]

  return candidateRoutes.map((route) => ({
    ...route,
    behavior: evaluatePolicy({
      ...runtime,
      targetType: 'route',
      targetKey: route.targetKey,
    }),
  }))
}
