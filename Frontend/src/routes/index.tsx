import { Navigate, Route, Routes } from 'react-router-dom'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { useUiStore } from '../app/store'
import { RoleNavigation } from '../components/RoleNavigation'
import { BudgetTableMobile } from '../features/budget/components/BudgetTable.mobile'
import { AreaCalculationPage } from '../features/area-calculation/AreaCalculationPage'
import { EvidencePage } from '../features/evidence/EvidencePage'
import { ContractorProfilePage } from '../features/access-control/ContractorProfilePage'
import { ForbiddenPage } from '../features/access-control/ForbiddenPage'
import { getPublicPreviewRoutes, getPublicPreviewVisualStyle } from '../features/access-control/publicPreviewGuard'
import { FloorPlanCanvas } from '../features/floor-plan/components/FloorPlanCanvas'
import { RouteGuard } from '../features/access-control/routeGuard.tsx'
import { OwnerDashboardPage } from '../features/dashboard/OwnerDashboardPage'
import { selectOwnerDashboardFixture } from '../features/dashboard/ownerFixtures'
import { AcceptanceWorkflow } from '../features/progress/components/AcceptanceWorkflow'
import { ProgressCheckInPage } from '../features/progress/components/ProgressCheckInPage'
import { ProgressTimelineMobile } from '../features/progress/components/ProgressTimeline.mobile'
import { coerceSupportedLocale } from '../i18n/policy'
import { PortalLayoutMobile } from '../layouts/PortalLayout.mobile'
import { endInitialLoadTrace, startInitialLoadTrace } from '../services/performanceTelemetry'
import type { RiskState, RoleType, ScopeType, VerificationState, ViewportMode } from '../types/domain'

function PlaceholderPage({ title }: { title: string }) {
  return (
    <section style={{ padding: '2rem' }}>
      <h2>{title}</h2>
      <p>Route placeholder scaffolded for role-aware portal implementation.</p>
    </section>
  )
}

function PublicPreviewPage() {
  const previewable = getPublicPreviewRoutes([
    '/dashboard',
    '/area-calculation',
    '/progress',
    '/floor-plan',
    '/budget',
    '/evidence',
    '/contractor/profile',
    '/admin/governance',
  ])
  const style = getPublicPreviewVisualStyle()

  return (
    <section className="portal-card" data-testid="public-preview-page">
      <h2>Public Preview</h2>
      <p>Theme: {style.theme}</p>
      <p>Sensitive modules are excluded from preview mode.</p>
      <ul>
        {previewable.map((route) => (
          <li key={route}>{route}</li>
        ))}
      </ul>
    </section>
  )
}

function detectViewportMode(): ViewportMode {
  if (window.innerWidth <= 767) {
    return 'mobile'
  }

  if (window.innerWidth <= 1080) {
    return 'tablet'
  }

  return 'desktop'
}

function PortalTopNav({ label }: { label: string }) {
  const { runtimeState } = useUiStore()
  const fixture = selectOwnerDashboardFixture(runtimeState.activeProjectId)

  return (
    <>
      <div className="brand-block">
        <p className="eyebrow">Prototype Review Build</p>
        <h1>ActionPro-P Hong Kong Portal</h1>
      </div>
      <nav className="top-nav-links" aria-label="Primary navigation">
        {fixture.navbarLinks.map((item) => (
          <a key={item.navKey} href={item.route} className="top-nav-link">
            {item.label}
          </a>
        ))}
      </nav>
      <div className="top-controls">
        <div className="control-group">
          <span>Journey</span>
          <strong>{label}</strong>
        </div>
        <div className="control-group">
          <span>HKID</span>
          <strong>Owner Profile</strong>
        </div>
      </div>
    </>
  )
}

function RouteShell({
  label,
  content,
  telemetryKey,
}: {
  label: string
  content: React.ReactNode
  telemetryKey: 'owner_dashboard' | 'contractor_dashboard'
}) {
  useEffect(() => {
    startInitialLoadTrace(telemetryKey)
    const frame = window.requestAnimationFrame(() => {
      endInitialLoadTrace(telemetryKey)
    })

    return () => {
      window.cancelAnimationFrame(frame)
    }
  }, [telemetryKey])

  return (
    <PortalLayoutMobile
      topNav={<PortalTopNav label={label} />}
      sideNav={<RoleNavigation />}
      content={content}
    />
  )
}

function BudgetPage() {
  return (
    <RouteShell
      label="Budget Control"
      telemetryKey="owner_dashboard"
      content={
        <>
          <section className="portal-card">
            <h2>Budget Control Center</h2>
            <p>Reference baseline, lock status, and extra-work review remain available on mobile H5.</p>
          </section>
          <BudgetTableMobile />
        </>
      }
    />
  )
}

function ProgressPage() {
  return (
    <RouteShell
      label="Progress Tracking"
      telemetryKey="owner_dashboard"
      content={
        <>
          <section className="portal-card">
            <h2>Progress Tracking</h2>
            <p>Timeline review and delay warnings stay readable with a mobile-friendly fallback layout.</p>
          </section>
          <ProgressTimelineMobile />
          <ProgressCheckInPage projectId="proj-hk-001" />
        </>
      }
    />
  )
}

function RuntimePolicyFixtureSync() {
  const location = useLocation()
  const { setRuntimeState } = useUiStore()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const roleType = params.get('role') as RoleType | null
    const scopeType = params.get('scope') as ScopeType | null
    const riskState = params.get('risk') as RiskState | null
    const verificationState = params.get('verification') as VerificationState | null
    const viewportMode = params.get('viewport') as ViewportMode | null
    const locale = coerceSupportedLocale(params.get('locale'))
    const activeProjectId = params.get('project') ?? 'proj-hk-001'
    const chatbotStatus = params.get('chatbot')

    const validRoles: RoleType[] = ['owner', 'contractor', 'cs_lawyer', 'admin']
    const validScopes: ScopeType[] = ['assigned_project', 'organization', 'regional', 'platform']
    const validRisk: RiskState[] = ['normal', 'orange', 'red']
    const validVerification: VerificationState[] = ['pending', 'verified', 'rejected']
    const validViewportModes: ViewportMode[] = ['mobile', 'tablet', 'desktop']
    const validChatbotStatus = ['healthy', 'degraded', 'unavailable'] as const

    setRuntimeState({
      roleType: roleType && validRoles.includes(roleType) ? roleType : 'owner',
      scopeType: scopeType && validScopes.includes(scopeType) ? scopeType : 'assigned_project',
      riskState: riskState && validRisk.includes(riskState) ? riskState : 'normal',
      verificationState:
        verificationState && validVerification.includes(verificationState)
          ? verificationState
          : 'verified',
      viewportMode:
        viewportMode && validViewportModes.includes(viewportMode)
          ? viewportMode
          : detectViewportMode(),
      locale,
      activeProjectId,
      chatbotStatus:
        chatbotStatus && validChatbotStatus.includes(chatbotStatus as (typeof validChatbotStatus)[number])
          ? (chatbotStatus as (typeof validChatbotStatus)[number])
          : 'healthy',
    })
  }, [location.search, setRuntimeState])

  useEffect(() => {
    const handleResize = () => {
      setRuntimeState({ viewportMode: detectViewportMode() })
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [setRuntimeState])

  return null
}

function ContractorPortalPage() {
  return (
    <RouteShell
      label="Contractor Portal"
      telemetryKey="contractor_dashboard"
      content={
        <section className="portal-card" data-testid="contractor-portal-page">
          <h2>Contractor Portal</h2>
          <p>Assigned-project actions and visibility remain scope-aware across mobile and desktop layouts.</p>
          <ProgressTimelineMobile />
        </section>
      }
    />
  )
}

function AdminPortalPage() {
  return (
    <RouteShell
      label="Admin Portal"
      telemetryKey="contractor_dashboard"
      content={
        <section className="portal-card" data-testid="admin-portal-page">
          <h2>Admin Portal</h2>
          <p>Governance modules are controlled by organization, regional, and platform scopes.</p>
        </section>
      }
    />
  )
}

export function AppRoutes() {
  return (
    <>
      <RuntimePolicyFixtureSync />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <RouteGuard targetKey="/dashboard">
              <OwnerDashboardPage />
            </RouteGuard>
          }
        />
        <Route
          path="/owner/dashboard"
          element={
            <RouteGuard targetKey="/dashboard">
              <OwnerDashboardPage />
            </RouteGuard>
          }
        />
        <Route
          path="/area-calculation"
          element={
            <RouteGuard targetKey="/area-calculation">
              <RouteShell
                label="Area Calculation"
                telemetryKey="owner_dashboard"
                content={<AreaCalculationPage />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/floor-plan"
          element={
            <RouteGuard targetKey="/floor-plan">
              <RouteShell
                label="Floor Plan"
                telemetryKey="owner_dashboard"
                content={<FloorPlanCanvas baselineArea={1000} />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/budget"
          element={
            <RouteGuard targetKey="/budget">
              <BudgetPage />
            </RouteGuard>
          }
        />
        <Route
          path="/progress"
          element={
            <RouteGuard targetKey="/progress">
              <ProgressPage />
            </RouteGuard>
          }
        />
        <Route
          path="/contracts"
          element={
            <RouteGuard targetKey="/contracts">
              <RouteShell
                label="Contract Management"
                telemetryKey="owner_dashboard"
                content={<PlaceholderPage title="Contract Management" />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/acceptance"
          element={
            <RouteGuard targetKey="/acceptance">
              <RouteShell
                label="Acceptance Center"
                telemetryKey="owner_dashboard"
                content={<AcceptanceWorkflow projectId="proj-hk-001" />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/payments"
          element={
            <RouteGuard targetKey="/payments">
              <RouteShell
                label="Payments"
                telemetryKey="owner_dashboard"
                content={<PlaceholderPage title="Payments" />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/evidence"
          element={
            <RouteGuard targetKey="/evidence">
              <EvidencePage />
            </RouteGuard>
          }
        />
        <Route
          path="/profile"
          element={
            <RouteGuard targetKey="/profile">
              <RouteShell
                label="Profile Center"
                telemetryKey="owner_dashboard"
                content={<PlaceholderPage title="Profile Center" />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/support"
          element={
            <RouteShell
              label="Support Center"
              telemetryKey="owner_dashboard"
              content={<PlaceholderPage title="Support Center" />}
            />
          }
        />
        <Route
          path="/preview"
          element={
            <RouteShell
              label="Public Preview"
              telemetryKey="owner_dashboard"
              content={<PublicPreviewPage />}
            />
          }
        />
        <Route
          path="/contractor-credit-management"
          element={
            <RouteGuard targetKey="/contractor-credit-management">
              <PlaceholderPage title="Contractor Credit Management" />
            </RouteGuard>
          }
        />
        <Route
          path="/contractor/dashboard"
          element={
            <RouteGuard targetKey="/contractor/dashboard">
              <ContractorPortalPage />
            </RouteGuard>
          }
        />
        <Route
          path="/contractor/profile"
          element={
            <RouteGuard targetKey="/contractor/profile">
              <RouteShell
                label="Contractor Profile"
                telemetryKey="contractor_dashboard"
                content={<ContractorProfilePage />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/governance"
          element={
            <RouteGuard targetKey="/admin/governance">
              <AdminPortalPage />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/risk-center"
          element={
            <RouteGuard targetKey="/admin/risk-center">
              <AdminPortalPage />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/audit-trail"
          element={
            <RouteGuard targetKey="/admin/audit-trail">
              <AdminPortalPage />
            </RouteGuard>
          }
        />
        <Route
          path="/forbidden"
          element={<ForbiddenPage reason="Access denied by role/scope policy." />}
        />
        <Route path="*" element={<Navigate to="/forbidden" replace />} />
      </Routes>
    </>
  )
}
