import type { ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'

import { SessionPolicyProvider } from '../services/sessionPolicy'
import { StoreProvider } from './store'
import { AuthProvider } from './authStore'

type AppProvidersProps = {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <BrowserRouter>
      <SessionPolicyProvider>
        <StoreProvider>
          <AuthProvider>{children}</AuthProvider>
        </StoreProvider>
      </SessionPolicyProvider>
    </BrowserRouter>
  )
}
