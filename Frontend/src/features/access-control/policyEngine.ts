import type {
  RiskState,
  RoleType,
  ScopeType,
  VerificationState,
  VisibilityBehavior,
} from '../../types/domain'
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
  { label: '我的項目', targetKey: '/dashboard' },
  { label: '面積計算', targetKey: '/area-calculation' },
  { label: '預算報價', targetKey: '/budget' },
  { label: '進度跟蹤', targetKey: '/progress' },
  { label: '合同管理', targetKey: '/contracts' },
  { label: '驗收中心', targetKey: '/acceptance' },
  { label: '支付管理', targetKey: '/payments' },
  { label: '證據包', targetKey: '/evidence' },
  { label: '個人中心', targetKey: '/profile' },
]

const ownerHiddenRoutes = ['/contractor-credit-management']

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
}): NavigationItem[] {
  const candidateRoutes =
    runtime.roleType === 'owner'
      ? ownerRoutes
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
