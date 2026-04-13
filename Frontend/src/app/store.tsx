/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type {
  ChatbotServiceStatus,
  RiskState,
  RoleType,
  ScopeType,
  SupportedLocale,
  VerificationState,
  ViewportMode,
} from '../types/domain'
import { DEFAULT_LOCALE, normalizeStoredLocale } from '../i18n/policy'

export type UiRuntimeState = {
  roleType: RoleType
  scopeType: ScopeType
  riskState: RiskState
  verificationState: VerificationState
  viewportMode: ViewportMode
  locale: SupportedLocale
  activeProjectId: string
  chatbotStatus: ChatbotServiceStatus['status']
}

type UiStoreValue = {
  runtimeState: UiRuntimeState
  setRuntimeState: (nextState: Partial<UiRuntimeState>) => void
  setLocale: (locale: SupportedLocale) => void
  setActiveProjectId: (projectId: string) => void
  setChatbotStatus: (status: ChatbotServiceStatus['status']) => void
  /** Monotonically increasing counter per project; incremented on new floorplan analysis. */
  projectResetCounters: Record<string, number>
  /** Call after submitting a new analysis so hooks that watch progress data can reset. */
  bumpProjectReset: (projectId: string) => void
}

const defaultRuntimeState: UiRuntimeState = {
  roleType: 'owner',
  scopeType: 'assigned_project',
  riskState: 'normal',
  verificationState: 'verified',
  viewportMode: 'desktop',
  locale: DEFAULT_LOCALE,
  activeProjectId: 'proj-hk-001',
  chatbotStatus: 'healthy',
}

const LOCALE_KEY = 'owner.locale'
const ACTIVE_PROJECT_KEY = 'owner.activeProjectId'

function readPersistedLocale(): SupportedLocale | null {
  if (typeof window === 'undefined') {
    return null
  }

  const locale = window.localStorage.getItem(LOCALE_KEY)
  return locale ? normalizeStoredLocale(locale) : null
}

function readPersistedProjectId(): string | null {
  if (typeof window === 'undefined') {
    return null
  }

  const projectId = window.localStorage.getItem(ACTIVE_PROJECT_KEY)
  return projectId && projectId.length > 0 ? projectId : null
}

const UiStoreContext = createContext<UiStoreValue | null>(null)

type StoreProviderProps = {
  children: ReactNode
}

export function StoreProvider({ children }: StoreProviderProps) {
  const [runtimeState, setRuntimeStateInternal] = useState<UiRuntimeState>(() => ({
    ...defaultRuntimeState,
    locale: readPersistedLocale() ?? defaultRuntimeState.locale,
    activeProjectId: readPersistedProjectId() ?? defaultRuntimeState.activeProjectId,
  }))
  const [projectResetCounters, setProjectResetCounters] = useState<Record<string, number>>({})

  const bumpProjectReset = useCallback((projectId: string) => {
    setProjectResetCounters(prev => ({ ...prev, [projectId]: (prev[projectId] ?? 0) + 1 }))
  }, [])

  const setRuntimeState = useCallback((nextState: Partial<UiRuntimeState>) => {
    setRuntimeStateInternal((prevState) => ({ ...prevState, ...nextState }))
  }, [])

  const setLocale = useCallback((locale: SupportedLocale) => {
    const nextLocale = normalizeStoredLocale(locale)

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCALE_KEY, nextLocale)
    }

    setRuntimeStateInternal((prevState) => ({ ...prevState, locale: nextLocale }))
  }, [])

  const setActiveProjectId = useCallback((activeProjectId: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ACTIVE_PROJECT_KEY, activeProjectId)
    }

    setRuntimeStateInternal((prevState) => ({ ...prevState, activeProjectId }))
  }, [])

  const setChatbotStatus = useCallback((chatbotStatus: ChatbotServiceStatus['status']) => {
    setRuntimeStateInternal((prevState) => ({ ...prevState, chatbotStatus }))
  }, [])

  const value = useMemo<UiStoreValue>(
    () => ({
      runtimeState,
      setRuntimeState,
      setLocale,
      setActiveProjectId,
      setChatbotStatus,
      projectResetCounters,
      bumpProjectReset,
    }),
    [runtimeState, setActiveProjectId, setChatbotStatus, setLocale, setRuntimeState, projectResetCounters, bumpProjectReset],
  )

  return <UiStoreContext.Provider value={value}>{children}</UiStoreContext.Provider>
}

export function useUiStore() {
  const contextValue = useContext(UiStoreContext)
  if (!contextValue) {
    throw new Error('useUiStore must be used within StoreProvider')
  }

  return contextValue
}
