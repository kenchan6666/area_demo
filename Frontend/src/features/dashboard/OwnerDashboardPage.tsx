import { useEffect } from 'react'

import { QuickToolsRail } from '../../components/QuickToolsRail'
import { RoleNavigation } from '../../components/RoleNavigation'
import { useUiStore } from '../../app/store'
import { PortalLayoutMobile } from '../../layouts/PortalLayout.mobile'
import { resolveMessage } from '../../i18n/messages'
import { getLocaleOptions } from '../../i18n/policy'
import { endInitialLoadTrace, startInitialLoadTrace } from '../../services/performanceTelemetry'
import { BudgetTableMobile } from '../budget/components/BudgetTable.mobile'
import { ProgressTimelineMobile } from '../progress/components/ProgressTimeline.mobile'
import { ChatbotMobilePanel } from './components/ChatbotMobilePanel'
import { OwnerSummaryCards } from './components/OwnerSummaryCards'
import { RiskBanner } from './components/RiskBanner'
import {
  selectOwnerDashboardFixture,
  selectRiskFixtureByLevel,
} from './ownerFixtures'

function OwnerTopNav() {
  const { runtimeState, setLocale } = useUiStore()
  const locale = runtimeState.locale
  const localeOptions = getLocaleOptions()

  return (
    <>
      <div className="brand-block">
        <p className="eyebrow">{resolveMessage('topNavPrototypeBuild', locale, 'ui')}</p>
        <h1>工程寶</h1>
      </div>
      <div className="top-controls">
        <div className="control-group">
          <span>{resolveMessage('topNavJourneyLabel', locale, 'ui')}</span>
          <strong>{resolveMessage('topNavProjects', locale, 'ui')}</strong>
        </div>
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
  const { runtimeState } = useUiStore()
  const fixture = selectOwnerDashboardFixture(runtimeState.activeProjectId, runtimeState.locale)
  const risk = runtimeState.riskState === 'red' ? selectRiskFixtureByLevel('critical', runtimeState.locale) : fixture.risk
  const footer =
    fixture.footer ??
    {
      privacyLabel: '私隱政策 PDPO',
      paymentLabel: 'FPS / Octopus',
      copyrightLabel: '© Hong Kong Reno Platform',
    }

  useEffect(() => {
    startInitialLoadTrace('owner_dashboard')
    const frame = window.requestAnimationFrame(() => {
      endInitialLoadTrace('owner_dashboard')
    })

    return () => {
      window.cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <PortalLayoutMobile
      topNav={<OwnerTopNav />}
      sideNav={<RoleNavigation />}
      footer={
        <div className="portal-footer" data-testid="owner-dashboard-footer">
          
         
          <span>{footer.copyrightLabel}</span>
        </div>
      }
      content={
        <>
          <RiskBanner risk={risk} />
          <OwnerSummaryCards
            budget={fixture.budget}
            progress={fixture.progress}
            contractor={fixture.contractor}
          />
          <QuickToolsRail isBudgetLocked={fixture.budget.isLocked} tools={fixture.quickTools} />
          <ChatbotMobilePanel chatbot={fixture.chatbot} />
          {runtimeState.viewportMode === 'mobile' ? (
            <>
              <BudgetTableMobile />
              <ProgressTimelineMobile />
            </>
          ) : null}
        </>
      }
    />
  )
}