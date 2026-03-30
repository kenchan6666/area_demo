import type { ReactNode } from 'react'

type PortalLayoutProps = {
  topNav: ReactNode
  sideNav: ReactNode
  content: ReactNode
  footer?: ReactNode
}

export function PortalLayout({ topNav, sideNav, content, footer }: PortalLayoutProps) {
  const fallbackFooter = (
    <div className="portal-footer" data-testid="portal-compliance-footer">
      <span>私隱政策 PDPO</span>
      <span>FPS / Octopus</span>
      <span>© Hong Kong Reno Platform</span>
    </div>
  )

  return (
    <div className="portal-layout-root no-quick-tools">
      <header className="portal-layout-top-nav">{topNav}</header>
      <div className="portal-layout-body" style={{ display: 'grid', gridTemplateColumns: '240px 1fr' }}>
        <aside className="portal-layout-side-nav">{sideNav}</aside>
        <main className="portal-layout-content" style={{ maxWidth: 'var(--portal-max-width)' }}>
          {content}
        </main>
      </div>
      <footer className="portal-layout-footer">{footer ?? fallbackFooter}</footer>
    </div>
  )
}
