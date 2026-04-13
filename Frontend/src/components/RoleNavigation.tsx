import { Link } from 'react-router-dom'

import { useUiStore } from '../app/store'
import { buildNavigationModel } from '../features/access-control/policyEngine'
import { ProjectSwitcher } from '../features/dashboard/components/ProjectSwitcher'

export function RoleNavigation() {
  const { runtimeState } = useUiStore()
  const allItems = buildNavigationModel(runtimeState).filter(
    (item) => item.behavior !== 'hidden' && item.behavior !== 'forbidden',
  )
  const mainItems = allItems.filter((item) => item.targetKey !== '/history')
  const historyItem = allItems.find((item) => item.targetKey === '/history')

  return (
    <aside className="left-nav" data-testid="role-navigation">
      <h2>{runtimeState.roleType.toUpperCase()} Menu</h2>
      <ProjectSwitcher />
      <ul>
        {mainItems.map((item) => (
          <li key={item.targetKey}>
            <Link to={item.targetKey}>{item.label}</Link>
          </li>
        ))}
      </ul>
      {historyItem && (
        <div className="left-nav-bottom">
          <Link to={historyItem.targetKey} className="left-nav-history-link">
            {historyItem.label}
          </Link>
        </div>
      )}
    </aside>
  )
}
