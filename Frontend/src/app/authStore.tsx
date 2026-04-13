/**
 * Auth store for 015-user-auth-records.
 * Uses React Context + useState, matching existing StoreProvider pattern.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { me, logout as apiLogout, type UserPublic } from '../services/authClient'

/** Prefixes for per-project localStorage keys — cleared when a different user logs in */
const AREA_CALC_KEY_PREFIXES = [
  'latest-analysis-result-',
  'active-budget-analysis-',
  'area-editor-state-',
  'area-edit-drafts-',
  'selection-to-budget-payload-',
  'budget-quote-saved-',
  'progress-timeline-',
  'progress-completion-',
]
const LAST_USER_KEY = 'auth-last-user-id'

function clearAreaCalcCache() {
  const keysToRemove: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && AREA_CALC_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      keysToRemove.push(key)
    }
  }
  keysToRemove.forEach((k) => localStorage.removeItem(k))
}

function handleUserChange(newUserId: string | null) {
  if (newUserId === null) {
    // Logout: keep LAST_USER_KEY and analysis cache so same user can restore on re-login
    return
  }
  const prevId = localStorage.getItem(LAST_USER_KEY)
  if (newUserId !== prevId) {
    // Different user logging in → wipe previous user's analysis cache
    clearAreaCalcCache()
    localStorage.setItem(LAST_USER_KEY, newUserId)
  }
}

interface AuthState {
  currentUser: UserPublic | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthStoreValue extends AuthState {
  setCurrentUser: (user: UserPublic | null) => void
  checkAuth: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthStoreValue | null>(null)

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [currentUser, setCurrentUserState] = useState<UserPublic | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const setCurrentUser = useCallback((user: UserPublic | null) => {
    handleUserChange(user?.id ?? null)
    setCurrentUserState(user)
  }, [])

  const checkAuth = useCallback(async () => {
    setIsLoading(true)
    try {
      const user = await me()
      handleUserChange(user?.id ?? null)
      setCurrentUserState(user)
    } catch {
      setCurrentUserState(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch {
      // ignore network errors on logout
    } finally {
      handleUserChange(null)
      setCurrentUserState(null)
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const value = useMemo<AuthStoreValue>(
    () => ({
      currentUser,
      isAuthenticated: currentUser !== null,
      isLoading,
      setCurrentUser,
      checkAuth,
      logout,
    }),
    [currentUser, isLoading, setCurrentUser, checkAuth, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthStore(): AuthStoreValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuthStore must be used within AuthProvider')
  }
  return ctx
}
