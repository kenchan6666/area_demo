import type { ReactNode } from 'react'

type PortalLayoutProps = {
  topNav: ReactNode
  sideNav: ReactNode
  content: ReactNode
}

export function PortalLayout({ topNav, sideNav, content }: PortalLayoutProps) {
  return (
    <div className="portal-layout-root no-quick-tools">
      <header className="portal-layout-top-nav">{topNav}</header>
      <div className="portal-layout-body" style={{ display: 'grid', gridTemplateColumns: '240px 1fr' }}>
        <aside className="portal-layout-side-nav">{sideNav}</aside>
        <main className="portal-layout-content" style={{ maxWidth: 'var(--portal-max-width)' }}>
          {content}
        </main>
      </div>
    </div>
  )
}
