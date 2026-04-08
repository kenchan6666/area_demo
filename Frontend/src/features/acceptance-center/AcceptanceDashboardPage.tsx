import { useEffect } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import { AcceptanceReadinessCard } from './components/AcceptanceReadinessCard'
import { LegalReminderBanner } from './components/LegalReminderBanner'
import { useAcceptanceCenterStore } from './state/acceptanceCenterStore'

export function AcceptanceDashboardPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const { dashboard, loadDashboard } = useAcceptanceCenterStore()

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  return (
    <section data-testid="acceptance-dashboard-page">
      <h2>{resolveMessage('acceptanceDashboardTitle', locale, 'ui')}</h2>
      <AcceptanceReadinessCard
        checklistCompletionPercent={dashboard?.readinessSummary.checklistCompletionPercent ?? 0}
        openDefectCount={dashboard?.readinessSummary.openDefectCount ?? 0}
        unresolvedMajorDefectCount={dashboard?.readinessSummary.unresolvedMajorDefectCount ?? 0}
        acceptanceReadiness={dashboard?.readinessSummary.acceptanceReadiness ?? false}
      />
      <LegalReminderBanner />
    </section>
  )
}
