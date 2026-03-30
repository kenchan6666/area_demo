import { useEffect } from 'react'

import { QuickToolsRail } from '../../components/QuickToolsRail'
import { RoleNavigation } from '../../components/RoleNavigation'
import { useUiStore } from '../../app/store'
import { PortalLayoutMobile } from '../../layouts/PortalLayout.mobile'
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
  return (
    <>
      <div className="brand-block">
        <p className="eyebrow">Prototype Review Build</p>
        <h1>ActionPro-P Hong Kong Portal</h1>
      </div>
      <div className="top-controls">
        <div className="control-group">
          <span>Journey</span>
          <strong>Owner Dashboard</strong>
        </div>
      </div>
    </>
  )
}

export function OwnerDashboardPage() {
  const { runtimeState } = useUiStore()
  const fixture = selectOwnerDashboardFixture(runtimeState.activeProjectId)
  const risk = runtimeState.riskState === 'red' ? selectRiskFixtureByLevel('critical') : fixture.risk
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
          <span>{footer.privacyLabel}</span>
          <span>{footer.paymentLabel}</span>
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