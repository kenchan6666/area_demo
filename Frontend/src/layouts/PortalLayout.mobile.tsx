import type { ReactNode } from 'react'
import { useState } from 'react'

import { useUiStore } from '../app/store'
import { MobileTabNav } from '../components/MobileTabNav'
import { useSessionTimeoutFlow } from '../services/sessionTimeoutFlow'

type PortalLayoutMobileProps = {
  topNav: ReactNode
  sideNav: ReactNode
  content: ReactNode
  quickTools?: ReactNode
  footer?: ReactNode
}

export function PortalLayoutMobile({
  topNav,
  sideNav,
  content,
  quickTools,
  footer,
}: PortalLayoutMobileProps) {
  const { runtimeState } = useUiStore()
  const { warningState, reauthenticate } = useSessionTimeoutFlow()
  const isMobile = runtimeState.viewportMode === 'mobile'
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)

  return (
    <div
      className={`portal-shell viewport-${runtimeState.viewportMode}`}
      data-viewport-mode={runtimeState.viewportMode}
    >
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
            <div id="owner-mobile-drawer" className="mobile-sidebar-drawer" data-testid="mobile-sidebar-drawer">
              {sideNav}
            </div>
          ) : null}
          <main className="main-content mobile-main-content">{content}</main>
          {quickTools ? <div className="mobile-quick-tools">{quickTools}</div> : null}
          <MobileTabNav />
        </div>
      ) : (
        <div className="layout-grid">
          <aside className="left-nav">{sideNav}</aside>
          <main className="main-content">{content}</main>
          {quickTools ? quickTools : null}
        </div>
      )}

      {footer ? <footer className="portal-footer">{footer}</footer> : null}
    </div>
  )
}