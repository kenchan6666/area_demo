import type { ScopeType } from '../../types/domain'

export type AdminPortalRouteConfig = {
  targetKey: string
  label: string
  allowedScopes: ScopeType[]
}

export const adminPortalConfig: AdminPortalRouteConfig[] = [
  {
    targetKey: '/admin/governance',
    label: 'Governance Center',
    allowedScopes: ['organization', 'regional', 'platform'],
  },
  {
    targetKey: '/admin/risk-center',
    label: 'Risk Center',
    allowedScopes: ['organization', 'regional', 'platform'],
  },
  {
    targetKey: '/admin/audit-trail',
    label: 'Audit Trail',
    allowedScopes: ['organization', 'regional', 'platform'],
  },
]
