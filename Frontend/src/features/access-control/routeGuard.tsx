import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'

import { useSessionPolicy } from '../../services/sessionPolicy'
import { useUiStore } from '../../app/store'
import { useAuthStore } from '../../app/authStore'
import { evaluatePolicy } from './policyEngine'

type RouteGuardProps = {
  targetKey: string
  children: ReactNode
}

export function RouteGuard({ targetKey, children }: RouteGuardProps) {
  const { runtimeState } = useUiStore()
  const { isSessionExpired } = useSessionPolicy()
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return null
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (isSessionExpired) {
    return <Navigate to="/forbidden?reason=session_expired" replace />
  }

  const behavior = evaluatePolicy({
    roleType: runtimeState.roleType,
    scopeType: runtimeState.scopeType,
    riskState: runtimeState.riskState,
    verificationState: runtimeState.verificationState,
    targetType: 'route',
    targetKey,
  })

  if (behavior === 'hidden' || behavior === 'forbidden') {
    return <Navigate to="/forbidden?reason=role_scope_denied" replace />
  }

  return <>{children}</>
}
