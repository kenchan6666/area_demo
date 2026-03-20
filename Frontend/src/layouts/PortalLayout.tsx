import type { ReactNode } from 'react'

type PortalLayoutProps = {
  topNav: ReactNode
  sideNav: ReactNode
  content: ReactNode
  quickTools?: ReactNode
  footer?: ReactNode
}

export function PortalLayout({ topNav, sideNav, content, quickTools, footer }: PortalLayoutProps) {
  return (
    <div className="portal-layout-root">
      <header className="portal-layout-top-nav">{topNav}</header>
      <div className="portal-layout-body" style={{ display: 'grid', gridTemplateColumns: '240px 1fr auto' }}>
        <aside className="portal-layout-side-nav">{sideNav}</aside>
        <main className="portal-layout-content" style={{ maxWidth: 'var(--portal-max-width)' }}>
          {content}
        </main>
        {quickTools ? <aside className="portal-layout-quick-tools">{quickTools}</aside> : null}
      </div>
      {footer ? <footer className="portal-layout-footer">{footer}</footer> : null}
    </div>
  )
}
