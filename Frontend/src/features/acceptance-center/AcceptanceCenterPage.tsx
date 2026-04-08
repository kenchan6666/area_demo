import { AcceptanceDashboardPage } from './AcceptanceDashboardPage'
import { AcceptanceSummaryPage } from './AcceptanceSummaryPage'
import { DefectDetailPage } from './DefectDetailPage'
import { InspectionPage } from './InspectionPage'

export function AcceptanceCenterPage() {
  return (
    <section data-testid="acceptance-center-page">
      <AcceptanceDashboardPage />
      <InspectionPage />
      <DefectDetailPage />
      <AcceptanceSummaryPage />
    </section>
  )
}
