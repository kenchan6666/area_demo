/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

const IDLE_TIMEOUT_MINUTES = 30
const IDLE_TIMEOUT_MS = IDLE_TIMEOUT_MINUTES * 60 * 1000
const ACTIVITY_EVENTS = ['click', 'keydown', 'mousemove', 'touchstart'] as const

type SessionPolicyValue = {
  idleTimeoutMinutes: number
  warningLeadSeconds: number
  isSessionExpired: boolean
  expiresAt: number | null
  refreshActivity: () => void
  expireSession: () => void
}

const WARNING_LEAD_SECONDS = 120

const SessionPolicyContext = createContext<SessionPolicyValue | null>(null)

type SessionPolicyProviderProps = {
  children: ReactNode
}

export function SessionPolicyProvider({ children }: SessionPolicyProviderProps) {
  const [isSessionExpired, setIsSessionExpired] = useState(false)
  const [expiresAt, setExpiresAt] = useState<number | null>(() => Date.now() + IDLE_TIMEOUT_MS)
  const timerRef = useRef<number | null>(null)

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
    }
  }, [])

  const expireSession = useCallback(() => {
    setIsSessionExpired(true)
    setExpiresAt(null)
    clearTimer()
  }, [clearTimer])

  const scheduleExpiry = useCallback(() => {
    clearTimer()
    const nextExpiry = Date.now() + IDLE_TIMEOUT_MS
    setExpiresAt(nextExpiry)
    timerRef.current = window.setTimeout(() => {
      setIsSessionExpired(true)
      setExpiresAt(null)
    }, IDLE_TIMEOUT_MS)
  }, [clearTimer])

  const refreshActivity = useCallback(() => {
    setIsSessionExpired(false)
    scheduleExpiry()
  }, [scheduleExpiry])

  useEffect(() => {
    const remainingMs = expiresAt ? Math.max(0, expiresAt - Date.now()) : IDLE_TIMEOUT_MS
    timerRef.current = window.setTimeout(() => {
      setIsSessionExpired(true)
      setExpiresAt(null)
    }, remainingMs)

    const handleActivity = () => {
      refreshActivity()
    }

    ACTIVITY_EVENTS.forEach((eventName) => {
      window.addEventListener(eventName, handleActivity)
    })

    return () => {
      ACTIVITY_EVENTS.forEach((eventName) => {
        window.removeEventListener(eventName, handleActivity)
      })
      clearTimer()
    }
  }, [clearTimer, expiresAt, refreshActivity])

  const value = useMemo<SessionPolicyValue>(
    () => ({
      idleTimeoutMinutes: IDLE_TIMEOUT_MINUTES,
      warningLeadSeconds: WARNING_LEAD_SECONDS,
      isSessionExpired,
      expiresAt,
      refreshActivity,
      expireSession,
    }),
    [expireSession, expiresAt, isSessionExpired, refreshActivity],
  )

  return <SessionPolicyContext.Provider value={value}>{children}</SessionPolicyContext.Provider>
}

export function useSessionPolicy() {
  const contextValue = useContext(SessionPolicyContext)
  if (!contextValue) {
    throw new Error('useSessionPolicy must be used within SessionPolicyProvider')
  }

  return contextValue
}
