import type { RiskState, RoleType, ScopeType, VerificationState, ViewportMode } from '../../src/types/domain'

export type TestRuntimeFixture = {
  roleType: RoleType
  scopeType: ScopeType
  riskState: RiskState
  verificationState: VerificationState
  viewportMode: ViewportMode
}

export const ownerDesktopFixture: TestRuntimeFixture = {
  roleType: 'owner',
  scopeType: 'assigned_project',
  riskState: 'normal',
  verificationState: 'verified',
  viewportMode: 'desktop',
}

export const contractorRedRiskFixture: TestRuntimeFixture = {
  roleType: 'contractor',
  scopeType: 'assigned_project',
  riskState: 'red',
  verificationState: 'verified',
  viewportMode: 'desktop',
}

export const contractorPendingVerificationFixture: TestRuntimeFixture = {
  roleType: 'contractor',
  scopeType: 'assigned_project',
  riskState: 'normal',
  verificationState: 'pending',
  viewportMode: 'desktop',
}

export const adminOrganizationFixture: TestRuntimeFixture = {
  roleType: 'admin',
  scopeType: 'organization',
  riskState: 'normal',
  verificationState: 'verified',
  viewportMode: 'desktop',
}

export const viewportFixtures: ViewportMode[] = ['mobile', 'tablet', 'desktop']
