import { useEffect, useMemo, useState } from 'react'

import type { ChatbotServiceStatus } from '../types/domain'
import { useSessionPolicy } from './sessionPolicy'

type SessionWarningState = {
  isWarningVisible: boolean
  isProtectedActionBlocked: boolean
  secondsRemaining: number
}

export type ChatbotAvailabilityState = {
  isAvailable: boolean
  isDisabled: boolean
  fallbackSupportRoute: string
  outageMessage?: string
}

export function resolveChatbotAvailabilityState(
  status: ChatbotServiceStatus['status'],
  fallbackSupportRoute: string,
  outageMessage?: string,
): ChatbotAvailabilityState {
  if (status === 'healthy') {
    return {
      isAvailable: true,
      isDisabled: false,
      fallbackSupportRoute,
    }
  }

  return {
    isAvailable: false,
    isDisabled: true,
    fallbackSupportRoute,
    outageMessage,
  }
}

export function useSessionTimeoutFlow() {
  const { expiresAt, isSessionExpired, refreshActivity, warningLeadSeconds } = useSessionPolicy()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!expiresAt) {
      return
    }

    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [expiresAt])

  const secondsRemaining = expiresAt ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : 0

  const warningState = useMemo<SessionWarningState>(
    () => ({
      isWarningVisible:
        !isSessionExpired && secondsRemaining > 0 && secondsRemaining <= warningLeadSeconds,
      isProtectedActionBlocked: isSessionExpired,
      secondsRemaining,
    }),
    [isSessionExpired, secondsRemaining, warningLeadSeconds],
  )

  function reauthenticate() {
    refreshActivity()
  }

  return { warningState, reauthenticate }
}