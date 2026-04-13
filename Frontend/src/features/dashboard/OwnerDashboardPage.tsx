import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { RoleNavigation } from '../../components/RoleNavigation'
import { useUiStore } from '../../app/store'
import { useAuthStore } from '../../app/authStore'
import { PortalLayoutMobile } from '../../layouts/PortalLayout.mobile'
import { resolveMessage } from '../../i18n/messages'
import { getLocaleOptions } from '../../i18n/policy'
import { endInitialLoadTrace, startInitialLoadTrace } from '../../services/performanceTelemetry'
import { useProgressTrackingState } from '../progress/hooks/useProgressTrackingState'
import type { DailyProgressCell } from '../progress/types/timeline'
import { useWorkflowStepStatus } from './hooks/useWorkflowStepStatus'
import { ProjectProgressPie } from './components/ProjectProgressPie'
import { ProjectSelectorPanel } from './components/ProjectSelectorPanel'
import { WorkflowStepList } from './components/WorkflowStepList'
import { selectOwnerDashboardFixture } from './ownerFixtures'
import './dashboard.css'

/**
 * Total  = all "filled" cells in the daily grid (red + green, i.e. every scheduled task cell).
 * Completed = cells the user has ticked green (nodeCompletionMap[key] === true).
 */
function computeProgressSummary(
  dailyGrid: DailyProgressCell[] | undefined,
  nodeCompletionMap: Record<string, boolean>,
) {
  const filledCells = (dailyGrid ?? []).filter((c) => c.marker === 'filled')
  const totalCount = filledCells.length
  if (totalCount === 0) return { completedCount: 0, totalCount: 0, completionRate: 0, hasData: false }

  const completedCount = filledCells.filter(
    (c) => nodeCompletionMap[`${c.itemCode}-${c.date}`] === true,
  ).length

  return {
    completedCount,
    totalCount,
    completionRate: completedCount / totalCount,
    hasData: true,
  }
}

function resolveNavLabel(navKey: string, locale: Parameters<typeof resolveMessage>[1]) {
  switch (navKey) {
    case 'home': return resolveMessage('topNavHome', locale, 'ui')
    case 'projects': return resolveMessage('topNavProjects', locale, 'ui')
    case 'tools': return resolveMessage('topNavTools', locale, 'ui')
    case 'contracts': return resolveMessage('topNavContracts', locale, 'ui')
    case 'support': return resolveMessage('topNavSupport', locale, 'ui')
    default: return navKey
  }
}

function OwnerTopNav() {
  const { runtimeState, setLocale } = useUiStore()
  const { currentUser, logout } = useAuthStore()
  const navigate = useNavigate()
  const locale = runtimeState.locale
  const activeProjectId = runtimeState.activeProjectId
  const localeOptions = getLocaleOptions()
  const fixture = selectOwnerDashboardFixture(activeProjectId, locale)

  return (
    <>
      <div className="brand-block">
        <p className="eyebrow">{resolveMessage('topNavPrototypeBuild', locale, 'ui')}</p>
        <h1>工程寶</h1>
      </div>
      <nav className="top-nav-links" aria-label="Primary navigation">
        {fixture.navbarLinks.map((item) => (
          <a key={item.navKey} href={item.route} className="top-nav-link">
            {resolveNavLabel(item.navKey, locale)}
          </a>
        ))}
      </nav>
      <div className="top-controls">
        <div className="control-group">
          <span>{resolveMessage('topNavJourneyLabel', locale, 'ui')}</span>
          <strong>{resolveMessage('topNavProjects', locale, 'ui')}</strong>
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
            onChange={(event) => setLocale(event.target.value as typeof locale)}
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

export function OwnerDashboardPage() {
  const navigate = useNavigate()
  const { runtimeState, setActiveProjectId } = useUiStore()
  const locale = runtimeState.locale
  const activeProjectId = runtimeState.activeProjectId

  const fixture = selectOwnerDashboardFixture(activeProjectId, locale)
  const projects = fixture.projects

  const { stepData, ...stepStatus } = useWorkflowStepStatus(activeProjectId)

  const { timeline, nodeCompletionMap, loading: progressLoading } = useProgressTrackingState(activeProjectId)

  useEffect(() => {
    startInitialLoadTrace('owner_dashboard')
    const frame = window.requestAnimationFrame(() => {
      endInitialLoadTrace('owner_dashboard')
    })
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const progressSummary = computeProgressSummary(timeline?.dailyGrid, nodeCompletionMap)

  const hasProjects = projects.length > 0

  return (
    <PortalLayoutMobile
      topNav={<OwnerTopNav />}
      sideNav={<RoleNavigation />}
      content={
        <div className="dashboard-content">
          {/* Project Selector — US2 */}
          <div className="dashboard-section">
            <ProjectSelectorPanel
              projects={projects}
              activeId={activeProjectId}
              onSelect={setActiveProjectId}
              locale={locale}
            />
          </div>

          {hasProjects && (
            <>
              {/* Progress Pie — US1 */}
              <div className="dashboard-section">
                <ProjectProgressPie
                  summary={progressLoading ? { completedCount: 0, totalCount: 0, completionRate: 0, hasData: false } : progressSummary}
                  projectNotStarted={stepStatus.projectNotStarted && !timeline}
                  locale={locale}
                />
                {!timeline && !progressLoading && (
                  <p className="dashboard-progress-hint">
                    {resolveMessage('dashboardNoProgressData', locale, 'ui')}
                  </p>
                )}
              </div>

              {/* Workflow Steps — US3 */}
              <div className="dashboard-section">
                <WorkflowStepList
                  stepStatus={stepStatus}
                  stepData={stepData}
                  locale={locale}
                  onStepClick={(route) => navigate(route)}
                />
              </div>

              {/* View Progress Button — US4 */}
              <button
                type="button"
                className="dashboard-view-progress-btn"
                onClick={() => navigate('/progress')}
              >
                {resolveMessage('dashboardViewProgress', locale, 'ui')} →
              </button>
            </>
          )}
        </div>
      }
    />
  )
}
