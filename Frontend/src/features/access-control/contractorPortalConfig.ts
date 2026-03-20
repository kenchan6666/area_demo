import type { ScopeType } from '../../types/domain'

export type PortalRouteConfig = {
  targetKey: string
  label: string
  allowedScopes: ScopeType[]
}

export const contractorPortalConfig: PortalRouteConfig[] = [
  {
    targetKey: '/contractor/dashboard',
    label: 'Contractor Dashboard',
    allowedScopes: ['assigned_project'],
  },
  {
    targetKey: '/contractor/profile',
    label: 'Contractor Profile',
    allowedScopes: ['assigned_project'],
  },
  {
    targetKey: '/progress',
    label: 'Assigned Progress',
    allowedScopes: ['assigned_project'],
  },
]
