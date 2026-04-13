import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'

const HomePage = lazy(() => import('../features/homepage/HomePage'))

import { HistoryPage } from '../features/history/HistoryPage'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { useUiStore } from '../app/store'
import { useAuthStore } from '../app/authStore'
import { RoleNavigation } from '../components/RoleNavigation'
import { BudgetQuotePage } from '../features/budget/BudgetQuotePage'
import LoginPage from '../features/auth/LoginPage'
import RegisterPage from '../features/auth/RegisterPage'
import VerifyEmailPage from '../features/auth/VerifyEmailPage'
import ForgotPasswordPage from '../features/auth/ForgotPasswordPage'
import ResetPasswordPage from '../features/auth/ResetPasswordPage'
import { RenovationSelectionPage } from '../features/renovation-selection/RenovationSelectionPage'
import { AreaCalculationPage } from '../features/area-calculation/AreaCalculationPage'
import { EvidencePage } from '../features/evidence/EvidencePage'
import { ForbiddenPage } from '../features/access-control/ForbiddenPage'
import { RouteGuard } from '../features/access-control/routeGuard.tsx'
import { OwnerDashboardPage } from '../features/dashboard/OwnerDashboardPage'
import { selectOwnerDashboardFixture } from '../features/dashboard/ownerFixtures'
import { ContractManagementPage } from '../features/contract-management/ContractManagementPage'
import { AcceptanceCenterPage } from '../features/acceptance-center/AcceptanceCenterPage'
import { PaymentsPage } from '../features/payments/PaymentsPage'
import { ProfileCenterPage } from '../features/profile-center/ProfileCenterPage'
import { VerificationCenterPage } from '../features/profile-center/VerificationCenterPage'
import { AdminProfileConsolePage } from '../features/profile-center/AdminProfileConsolePage'
import { ProgressTimelineMobile } from '../features/progress/components/ProgressTimeline.mobile'
import { ProgressTrackingPage } from '../features/progress/ProgressTrackingPage'
import { resolveMessage } from '../i18n/messages'
import { coerceSupportedLocale, getLocaleOptions } from '../i18n/policy'
import { resolveFeatureCatalogMessage } from '../i18n/featureCatalog'
import { PortalLayoutMobile } from '../layouts/PortalLayout.mobile'
import { endInitialLoadTrace, startInitialLoadTrace } from '../services/performanceTelemetry'
import type { RiskState, RoleType, ScopeType, SupportedLocale, VerificationState, ViewportMode } from '../types/domain'

function PlaceholderPage({ title }: { title: string }) {
  const { runtimeState } = useUiStore()

  return (
    <section style={{ padding: '2rem' }}>
      <h2>{localizeShellTitle(title, runtimeState.locale)}</h2>
      <p>{resolveMessage('routePlaceholderDescription', runtimeState.locale, 'ui')}</p>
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

function resolveTopNavLinkLabel(navKey: string, locale: SupportedLocale) {
  switch (navKey) {
    case 'home':
      return resolveMessage('topNavHome', locale, 'ui')
    case 'projects':
      return resolveMessage('topNavProjects', locale, 'ui')
    case 'tools':
      return resolveMessage('topNavTools', locale, 'ui')
    case 'contracts':
      return resolveMessage('topNavContracts', locale, 'ui')
    case 'support':
      return resolveMessage('topNavSupport', locale, 'ui')
    default:
      return navKey
  }
}

function localizeShellTitle(title: string, locale: SupportedLocale) {
  switch (title) {
    case 'Owner Dashboard':
      return resolveMessage('topNavProjects', locale, 'ui')
    case 'Profile Center':
      return resolveFeatureCatalogMessage('profileCenterTitle', locale)
    case 'Support Center':
      return resolveFeatureCatalogMessage('supportCenterTitle', locale)
    case 'Contract Management':
      return resolveMessage('contractManagementTitle', locale, 'ui')
    case 'Acceptance Center':
      return resolveMessage('sideNavAcceptance', locale, 'ui')
    case 'Payments':
      return resolveMessage('sideNavPayments', locale, 'ui')
    case 'Evidence & Compliance':
      return resolveMessage('sideNavEvidence', locale, 'ui')
    case 'Area Calculation':
      return resolveMessage('sideNavAreaCalc', locale, 'ui')
    case 'Renovation Selection':
      return resolveMessage('sideNavRenovationSelect', locale, 'ui')
    case 'Progress Tracking':
      return resolveMessage('sideNavProgress', locale, 'ui')
    case 'Budget Control':
      return resolveMessage('sideNavBudget', locale, 'ui')
    default:
      return title
  }
}

function PortalTopNav({ label }: { label: string }) {
  const { runtimeState, setLocale } = useUiStore()
  const { currentUser, logout } = useAuthStore()
  const locale = runtimeState.locale
  const fixture = selectOwnerDashboardFixture(runtimeState.activeProjectId)
  const localeOptions = getLocaleOptions()
  const navigate = useNavigate()

  return (
    <>
      <div className="brand-block">
        <p className="eyebrow">{resolveMessage('topNavPrototypeBuild', locale, 'ui')}</p>
        <h1>工程寶</h1>
      </div>
      <nav className="top-nav-links" aria-label="Primary navigation">
        {fixture.navbarLinks.map((item) => (
          <a key={item.navKey} href={item.route} className="top-nav-link">
            {resolveTopNavLinkLabel(item.navKey, locale)}
          </a>
        ))}
      </nav>
        <div className="top-controls">
        <div className="control-group">
          <span>{resolveMessage('topNavJourneyLabel', locale, 'ui')}</span>
          <strong>{localizeShellTitle(label, locale)}</strong>
        </div>
        {currentUser && (
          <div className="control-group">
            <span>{currentUser.display_name || currentUser.username}</span>
            <button
              onClick={async () => { await logout(); navigate('/login', { replace: true }) }}
              style={{
                background: 'none',
                border: '1px solid var(--b-default)',
                borderRadius: '6px',
                padding: '4px 10px',
                fontSize: '13px',
                cursor: 'pointer',
                color: 'var(--t-700)',
                fontFamily: 'var(--font-body)',
              }}
            >
              {resolveMessage('topNavSignOut', locale, 'ui')}
            </button>
          </div>
        )}
        <div className="control-group locale-control-group">
          <span>{resolveMessage('languageSelectorLabel', locale, 'ui')}</span>
          <select
            id="locale-selector"
            data-testid="locale-selector"
            aria-label={resolveMessage('languageSelectorLabel', locale, 'ui')}
            value={locale}
            onChange={(event) => setLocale(event.target.value as SupportedLocale)}
          >
            {localeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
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
            <p>根據面積分析結果生成房間級區間報價與總價區間。</p>
          </section>
          <BudgetQuotePage />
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
            <p>施工項目可多選並持久保存，打勾後即標記完成。</p>
          </section>
          <ProgressTrackingPage />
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
    const localeParam = params.get('locale')
    const activeProjectParam = params.get('project')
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
      ...(localeParam ? { locale: coerceSupportedLocale(localeParam) } : {}),
      ...(activeProjectParam ? { activeProjectId: activeProjectParam } : {}),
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
        {/* Public auth routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route
          path="/"
          element={
            <Suspense fallback={null}>
              <HomePage />
            </Suspense>
          }
        />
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
              <PlaceholderPage title="Floor Plan" />
            </RouteGuard>
          }
        />
        <Route
          path="/renovation-selection"
          element={
            <RouteGuard targetKey="/renovation-selection">
              <RouteShell
                label="Renovation Selection"
                telemetryKey="owner_dashboard"
                content={<RenovationSelectionPage />}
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
                content={<ContractManagementPage />}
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
                content={<AcceptanceCenterPage />}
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
                content={<PaymentsPage />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/profile-center"
          element={
            <RouteGuard targetKey="/profile">
              <Navigate to="/profile" replace />
            </RouteGuard>
          }
        />
        <Route
          path="/verification-center"
          element={
            <RouteGuard targetKey="/dashboard">
              <RouteShell
                label="Verification Center"
                telemetryKey="owner_dashboard"
                content={<VerificationCenterPage />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/admin/profile-center"
          element={
            <RouteGuard targetKey="/dashboard">
              <RouteShell
                label="Profile Review Console"
                telemetryKey="contractor_dashboard"
                content={<AdminProfileConsolePage />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/evidence"
          element={
            <RouteGuard targetKey="/evidence">
              <RouteShell
                label="Evidence & Compliance"
                telemetryKey="owner_dashboard"
                content={<EvidencePage />}
              />
            </RouteGuard>
          }
        />
        <Route
          path="/history"
          element={
            <RouteGuard targetKey="/dashboard">
              <RouteShell
                label="History"
                telemetryKey="owner_dashboard"
                content={<HistoryPage />}
              />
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
                content={<ProfileCenterPage />}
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
              <ContractorPortalPage />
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
