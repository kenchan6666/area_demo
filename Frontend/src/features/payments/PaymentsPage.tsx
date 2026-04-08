import { useEffect, useState } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage, resolvePaymentRiskLevelLabel, resolvePaymentRiskReasonLabel } from '../../i18n/messages'
import { LEGAL_PAYMENT_REMINDERS } from './constants'
import { executePayment, getPaymentWorkspace } from './services/paymentMockService'
import { selectBudgetRiskReasonCodes } from './state/paymentsStore'
import { MilestoneScheduleTable } from './components/MilestoneScheduleTable'
import { EvidenceExportPanel } from './components/EvidenceExportPanel'
import { PaymentTimelineTable } from './components/PaymentTimelineTable'
import { PaymentMethodDrawer } from './components/PaymentMethodDrawer'
import { ReleaseApprovalPanel } from './components/ReleaseApprovalPanel'
import { exportPaymentEvidencePack, getPaymentEvidenceTimeline } from './services/exportMockService'

export function PaymentsPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastExecution, setLastExecution] = useState<string | null>(null)
  const [exportRef, setExportRef] = useState<string | null>(null)
  const [timelineRows, setTimelineRows] = useState<ReturnType<typeof getPaymentEvidenceTimeline>['timeline']>([])
  const [workspace, setWorkspace] = useState<Awaited<ReturnType<typeof getPaymentWorkspace>> | null>(null)

  useEffect(() => {
    let mounted = true
    getPaymentWorkspace('proj-hk-001')
      .then((result) => {
        if (mounted) {
          setWorkspace(result)
        }
      })
      .catch((loadError) => {
        if (mounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load payments workspace')
        }
      })
      .finally(() => {
        if (mounted) {
          setTimelineRows(getPaymentEvidenceTimeline('proj-hk-001').timeline)
          setLoading(false)
        }
      })

    return () => {
      mounted = false
    }
  }, [])

  if (loading) {
    return <section className="portal-card">{resolveMessage('paymentsLoadingWorkspace', locale, 'ui')}</section>
  }

  if (error || !workspace) {
    return (
      <section className="portal-card">
        {resolveMessage('paymentsUnavailablePrefix', locale, 'ui')} {error ?? resolveMessage('paymentsUnknownError', locale, 'ui')}
      </section>
    )
  }

  const runPayment = async () => {
    const first = workspace.milestones[0]
    if (!first) {
      return
    }

    const result = await executePayment(first.id, {
      method: 'card',
      amount: first.amount,
      idempotencyKey: `run-${Date.now()}`,
    })
    setLastExecution(`${result.paymentAttempt.method}:${result.paymentAttempt.status}`)
  }

  const onExport = (format: 'csv' | 'pdf' | 'project_archive') => {
    const exportResult = exportPaymentEvidencePack('proj-hk-001', format)
    setExportRef(exportResult.exportRef)
  }

  return (
    <section className="portal-card" data-testid="payments-page">
      <h2>{resolveMessage('paymentsPageTitle', locale, 'ui')}</h2>
      <p>{resolveMessage('paymentsRiskLevel', locale, 'ui')}: {resolvePaymentRiskLevelLabel(workspace.budgetSummary.riskLevel, locale)}</p>
      <p>
        {resolveMessage('paymentsRiskReasons', locale, 'ui')}: {
          selectBudgetRiskReasonCodes().map((reasonCode) => resolvePaymentRiskReasonLabel(reasonCode, locale)).join(', ')
          || resolveMessage('paymentsNone', locale, 'ui')
        }
      </p>
      <p>
        {resolveMessage('paymentsTotals', locale, 'ui')
          .replace('{paid}', String(workspace.budgetSummary.paidValue))
          .replace('{remaining}', String(workspace.budgetSummary.remainingValue))}
      </p>
      <PaymentMethodDrawer />
      <button type="button" onClick={() => void runPayment()}>
        {resolveMessage('paymentsExecuteSample', locale, 'ui')}
      </button>
      {lastExecution ? <p>{resolveMessage('paymentsLastExecution', locale, 'ui')}: {lastExecution}</p> : null}
      <EvidenceExportPanel onExport={onExport} />
      {exportRef ? <p>{resolveMessage('paymentsExportReference', locale, 'ui')}: {exportRef}</p> : null}
      {workspace.budgetSummary.riskLevel === 'high' ? <p>{LEGAL_PAYMENT_REMINDERS.highRisk}</p> : null}
      <MilestoneScheduleTable milestones={workspace.milestones} />
      <PaymentTimelineTable items={timelineRows} />
      <ReleaseApprovalPanel
        releaseCheck={{
          acceptanceApproved: workspace.milestones.every((item) => item.acceptanceStatus === 'accepted'),
          majorDefectsOpen: workspace.milestones.some((item) => item.hasOpenMajorDefect),
          disputeOpen: workspace.milestones.some((item) => item.disputeOpen),
          homeownerApprovalRequired: workspace.milestones.some((item) => !item.homeownerApprovedAt),
          overrideEligible: workspace.milestones.some((item) => item.acceptanceStatus !== 'accepted'),
          canProceed: workspace.milestones.every(
            (item) => item.acceptanceStatus === 'accepted' && !item.hasOpenMajorDefect && !item.disputeOpen,
          ),
          reasons: workspace.budgetSummary.riskReasonCodes,
        }}
      />
    </section>
  )
}
