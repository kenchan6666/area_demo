import { Link } from 'react-router-dom'

import { useUiStore } from '../app/store'
import { buildNavigationModel } from '../features/access-control/policyEngine'
import { ProjectSwitcher } from '../features/dashboard/components/ProjectSwitcher'

export function RoleNavigation() {
  const { runtimeState } = useUiStore()
  const navItems = buildNavigationModel(runtimeState).filter((item) => item.behavior !== 'hidden')

  return (
    <aside className="left-nav" data-testid="role-navigation">
      <h2>{runtimeState.roleType.toUpperCase()} Menu</h2>
      <ProjectSwitcher />
      <ul>
        {navItems.map((item) => (
          <li key={item.targetKey}>
            {item.behavior === 'forbidden' ? (
              <span>{item.label}</span>
            ) : (
              <Link to={item.targetKey}>{item.label}</Link>
            )}
          </li>
        ))}
      </ul>
    </aside>
  )
}
