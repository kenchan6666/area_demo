import type { ReactNode } from 'react'
import { useState } from 'react'

import { useUiStore } from '../app/store'
import { MobileTabNav } from '../components/MobileTabNav'
import { useSessionTimeoutFlow } from '../services/sessionTimeoutFlow'

type PortalLayoutMobileProps = {
  topNav: ReactNode
  sideNav: ReactNode
  content: ReactNode
  footer?: ReactNode
}

export function PortalLayoutMobile({
  topNav,
  sideNav,
  content,
  footer,
}: PortalLayoutMobileProps) {
  const { runtimeState } = useUiStore()
  const { warningState, reauthenticate } = useSessionTimeoutFlow()
  const isMobile = runtimeState.viewportMode === 'mobile'
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div
      className={`portal-shell viewport-${runtimeState.viewportMode} no-quick-tools`}
      data-viewport-mode={runtimeState.viewportMode}
    >
      <div className="portal-atmosphere" aria-hidden="true" />
      <div className="portal-frame">
        <header className="top-nav">
          {isMobile ? (
            <button
              type="button"
              className="mobile-sidebar-toggle"
              onClick={() => setIsSidebarOpen((previous) => !previous)}
              aria-expanded={isSidebarOpen}
              aria-controls="owner-mobile-drawer"
            >
              Menu
            </button>
          ) : null}
          {topNav}
        </header>

        {warningState.isWarningVisible ? (
          <section className="session-warning-banner" data-testid="session-warning-banner">
            <p>
              Session will expire soon due to inactivity. Re-authenticate to continue protected actions.
            </p>
            <button type="button" onClick={reauthenticate}>
              Re-authenticate
            </button>
          </section>
        ) : null}

        {warningState.isProtectedActionBlocked ? (
          <section className="session-expired-banner" data-testid="session-expired-banner">
            <p>Session expired after 30 minutes of inactivity. Protected actions are blocked.</p>
            <button type="button" onClick={reauthenticate}>
              Sign in again
            </button>
          </section>
        ) : null}

        {isMobile ? (
          <div className="mobile-shell" data-testid="mobile-portal-shell">
            {isSidebarOpen ? (
              <>
                <button
                  type="button"
                  className="mobile-sidebar-scrim"
                  aria-label="Close navigation drawer"
                  onClick={() => setIsSidebarOpen(false)}
                />
                <div id="owner-mobile-drawer" className="mobile-sidebar-drawer" data-testid="mobile-sidebar-drawer">
                  {sideNav}
                </div>
              </>
            ) : null}
            <main className="main-content mobile-main-content">
              {content}
              {footer ? <footer className="portal-layout-footer">{footer}</footer> : null}
            </main>
            <MobileTabNav />
          </div>
        ) : (
          <div className="layout-grid">
            {sideNav}
            <main className="main-content">
              {content}
              {footer ? <footer className="portal-layout-footer">{footer}</footer> : null}
            </main>
          </div>
        )}
      </div>
    </div>
  )
}