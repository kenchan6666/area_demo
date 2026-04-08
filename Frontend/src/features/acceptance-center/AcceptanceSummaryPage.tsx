import { useEffect, useState } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import { CloseoutExportActions } from './components/CloseoutExportActions'
import { CloseoutPackagePanel } from './components/CloseoutPackagePanel'
import { ManualOverridePanel } from './components/ManualOverridePanel'
import { RetentionReleasePanel } from './components/RetentionReleasePanel'
import { SignatureTimeline } from './components/SignatureTimeline'
import { WarrantyCountdownCard } from './components/WarrantyCountdownCard'
import { useAcceptanceCenterStore } from './state/acceptanceCenterStore'

const CASE_ID = 'accept-case-hk-001'

export function AcceptanceSummaryPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const {
    dashboard,
    signatures,
    closeoutPackage,
    warrantyRecord,
    loadDashboard,
    decideAcceptance,
    signAcceptance,
    evaluatePaymentRelease,
    requestOverride,
    approveOverride,
    generateCloseout,
    exportCloseout,
    saveWarranty,
  } = useAcceptanceCenterStore()

  const [releaseState, setReleaseState] = useState<'blocked' | 'partial_released' | 'fully_released'>('blocked')

  useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  async function evaluate() {
    const result = await evaluatePaymentRelease(CASE_ID)
    setReleaseState(result.retentionReleaseState)
  }

  return (
    <section data-testid="acceptance-summary-page">
      <h2>{resolveMessage('acceptanceSummaryTitle', locale, 'ui')}</h2>
      <div className="portal-card">
        <button type="button" onClick={() => void decideAcceptance(CASE_ID, 'accepted')}>
          {resolveMessage('acceptanceDecisionAccept', locale, 'ui')}
        </button>
        <button type="button" onClick={() => void decideAcceptance(CASE_ID, 'accepted_with_defects')}>
          {resolveMessage('acceptanceDecisionAcceptWithDefects', locale, 'ui')}
        </button>
        <button type="button" onClick={() => void decideAcceptance(CASE_ID, 'rejected')}>
          {resolveMessage('acceptanceDecisionReject', locale, 'ui')}
        </button>
      </div>

      <SignatureTimeline
        signatures={signatures}
        onSign={(role, signerId, decisionAlignment) =>
          signAcceptance(CASE_ID, role, signerId, decisionAlignment)
        }
      />

      <RetentionReleasePanel
        finalPaymentBlocked={dashboard?.paymentStatus.finalPaymentBlocked ?? true}
        releaseState={releaseState}
        onEvaluate={evaluate}
      />

      <ManualOverridePanel
        onRequest={async (reason) => {
          const next = await requestOverride(CASE_ID, 'contractor-001', reason)
          return next.overrideRequestId
        }}
        onOwnerApprove={async (id) => {
          await approveOverride(id, 'owner', 'owner-001')
        }}
        onAdminApprove={async (id) => {
          await approveOverride(id, 'admin_finance', 'admin-001')
        }}
      />

      <CloseoutPackagePanel
        closeoutPackage={closeoutPackage}
        onGenerate={async () => {
          await generateCloseout(CASE_ID)
        }}
      />

      <CloseoutExportActions
        closeoutPackageId={closeoutPackage?.closeoutPackageId}
        onExport={async (format) => {
          const result = await exportCloseout(closeoutPackage?.closeoutPackageId ?? 'closeout-001', format)
          return result.exportRef
        }}
      />

      <WarrantyCountdownCard
        warrantyRecord={warrantyRecord}
        daysToExpiry={dashboard?.warrantyCountdown.daysToExpiry ?? null}
        onSave={async () => {
          await saveWarranty(CASE_ID, {
            warrantyStartDate: '2026-04-15',
            warrantyEndDate: '2027-04-14',
            coverageItems: ['Waterproofing', 'Cabinet hinges'],
            claimContactName: 'Main Contractor Support',
            claimContactPhone: '+852-3000-8899',
            reminderLeadDays: [90, 30, 7],
          })
        }}
      />
    </section>
  )
}
