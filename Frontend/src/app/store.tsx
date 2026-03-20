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
}

const defaultRuntimeState: UiRuntimeState = {
  roleType: 'owner',
  scopeType: 'assigned_project',
  riskState: 'normal',
  verificationState: 'verified',
  viewportMode: 'desktop',
  locale: 'zh-HK',
  activeProjectId: 'proj-hk-001',
  chatbotStatus: 'healthy',
}

const UiStoreContext = createContext<UiStoreValue | null>(null)

type StoreProviderProps = {
  children: ReactNode
}

export function StoreProvider({ children }: StoreProviderProps) {
  const [runtimeState, setRuntimeStateInternal] = useState<UiRuntimeState>(defaultRuntimeState)

  const setRuntimeState = useCallback((nextState: Partial<UiRuntimeState>) => {
    setRuntimeStateInternal((prevState) => ({ ...prevState, ...nextState }))
  }, [])

  const setLocale = useCallback((locale: SupportedLocale) => {
    setRuntimeStateInternal((prevState) => ({ ...prevState, locale }))
  }, [])

  const setActiveProjectId = useCallback((activeProjectId: string) => {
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
    }),
    [runtimeState, setActiveProjectId, setChatbotStatus, setLocale, setRuntimeState],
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
