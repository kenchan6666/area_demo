import { Link } from 'react-router-dom'

import { useUiStore } from '../app/store'
import { buildNavigationModel } from '../features/access-control/policyEngine'

export function MobileTabNav() {
  const { runtimeState } = useUiStore()
  const navItems = buildNavigationModel(runtimeState).filter(
    (item) => item.behavior !== 'hidden' && item.behavior !== 'forbidden',
  )

  return (
    <nav className="mobile-tab-nav" data-testid="mobile-tab-nav" aria-label="Mobile navigation">
      {navItems.map((item) => (
        <Link key={item.targetKey} className="mobile-tab-link" to={item.targetKey}>
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  )
}