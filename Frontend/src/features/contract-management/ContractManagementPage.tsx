import { useEffect } from 'react'
import { useMemo, useState } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './contract-management.css'
import { contractMockService } from './services/contractMockService'
import { canActivateContract, requiresPaymentRiskAcknowledgment, validateRequiredClauses } from './services/requiredClauseValidator'
import { scanContractRisks } from './services/riskMockService'
import { listEvidence, uploadEvidence, deleteEvidence, generateEvidenceBundle } from './services/evidenceMockService'
import { isReviewerRole } from './services/permissionPolicy'
import { emitTelemetry } from './services/telemetryEvents'
import { ContractDraftForm } from './components/ContractDraftForm'
import { LegalDisclaimer } from './components/LegalDisclaimer'
import { PaymentRiskAckModal } from './components/PaymentRiskAckModal'
import { SignatureStatusCard } from './components/SignatureStatusCard'
import { RiskFindingsPanel } from './components/RiskFindingsPanel'
import { VariationOrderPanel } from './components/VariationOrderPanel'
import { ProgressLegalReminderPanel } from './components/ProgressLegalReminderPanel'
import { DelayThresholdControl } from './components/DelayThresholdControl'
import { StructureSafetyAlertCard } from './components/StructureSafetyAlertCard'
import { EvidenceManagerPanel } from './components/EvidenceManagerPanel'
import { EvidenceBundlePanel } from './components/EvidenceBundlePanel'
import { ReviewerModeBanner } from './components/ReviewerModeBanner'
import { ReviewerSummaryPanel } from './components/ReviewerSummaryPanel'
import { CONTRACT_MANAGEMENT_DEFAULT_CASE_ID } from './constants'
import { useContractManagementStore } from './state/contractManagementStore'
import type { EvidenceBundleRecord, EvidenceItemRecord, EvidenceType } from './types'

export function ContractManagementPage() {
  const { runtimeState } = useUiStore()
  const { workspace, loading, error, loadWorkspace, delayThresholdDays, setDelayThresholdDays } =
    useContractManagementStore(CONTRACT_MANAGEMENT_DEFAULT_CASE_ID)
  const [insuranceText, setInsuranceText] = useState('')
  const [warrantyMonths, setWarrantyMonths] = useState(12)
  const [disputePathText, setDisputePathText] = useState('協商,調解,仲裁')
  const [materialSpecs, setMaterialSpecs] = useState<Record<string, string>>({})
  const [paymentAckReason, setPaymentAckReason] = useState('')
  const [showPaymentAckModal, setShowPaymentAckModal] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [isRiskScanning, setIsRiskScanning] = useState(false)
  const [riskScanError, setRiskScanError] = useState<string | null>(null)
  const [evidenceItems, setEvidenceItems] = useState<EvidenceItemRecord[]>([])
  const [evidenceBundle, setEvidenceBundle] = useState<EvidenceBundleRecord | null>(null)
  const [isBundleGenerating, setIsBundleGenerating] = useState(false)

  const isReviewer = isReviewerRole(runtimeState.roleType)

  useEffect(() => {
    void loadWorkspace()
    performance.mark('contracts-page-start')
  }, [loadWorkspace])

  useEffect(() => {
    if (workspace) {
      performance.mark('contracts-page-end')
      try {
        performance.measure('contracts-page-render', 'contracts-page-start', 'contracts-page-end')
      } catch {
        // measurement may fail if start mark was not set
      }
    }
  }, [workspace])

  useEffect(() => {
    if (!workspace) return
    void listEvidence(workspace.case.caseId).then(setEvidenceItems)
  }, [workspace])

  useEffect(() => {
    if (!workspace) {
      return
    }
    setInsuranceText('已包含勞工保險及第三者責任保險。')
    setWarrantyMonths(12)
    setDisputePathText('協商,調解,仲裁,小型申訴庭')
    setMaterialSpecs({ brand: 'Nippon', model: 'A100', grade: 'Premium', spec: 'Low VOC' })
  }, [workspace])

  const activeCase = workspace?.case
  const activeContract = workspace?.activeContract
  const signatures = workspace?.signatures ?? []
  const scopeItems = workspace?.scopeItems ?? []
  const paymentMilestones = workspace?.paymentMilestones ?? []
  const disputePath = useMemo(
    () => disputePathText.split(',').map((item) => item.trim()).filter(Boolean),
    [disputePathText],
  )
  const requiredClauseState = useMemo(
    () =>
      validateRequiredClauses({
        scopeItems,
        paymentMilestones,
        insuranceText,
        warrantyMonths,
        disputePath,
      }),
    [scopeItems, paymentMilestones, insuranceText, warrantyMonths, disputePath],
  )
  const needsPaymentAck = requiresPaymentRiskAcknowledgment(paymentMilestones)

  async function handleSaveDraft() {
    if (!activeContract) {
      return
    }
    const result = await contractMockService.saveContractDraft(activeContract.contractId, {
      scopeItems,
      paymentMilestones,
      clauseEdits: {},
      materialSpecs,
      warrantyMonths,
      insuranceText,
      disputePath,
    })
    emitTelemetry('draft_complete', { contractId: activeContract.contractId, hasErrors: result.validationErrors.length > 0 })
    setStatusMessage(result.validationErrors.length ? `保存完成，但仍缺少：${result.validationErrors.join(', ')}` : '草稿已保存，可進入簽署。')
    await loadWorkspace()
  }

  async function handleSign(partyRole: 'owner' | 'contractor') {
    if (!activeContract) {
      return
    }
    if (!requiredClauseState.isComplete) {
      setStatusMessage(`未可簽署，缺少關鍵條款：${requiredClauseState.missing.join(', ')}`)
      return
    }
    if (needsPaymentAck && !paymentAckReason.trim()) {
      setShowPaymentAckModal(true)
      return
    }

    const result = await contractMockService.signContract(activeContract.contractId, partyRole)
    emitTelemetry('contract_signed', { contractId: activeContract.contractId, partyRole })
    setStatusMessage(
      canActivateContract(result.signatures, requiredClauseState.isComplete, !needsPaymentAck || Boolean(paymentAckReason.trim()))
        ? '合約已正式生效。'
        : `${partyRole} 已簽署，等待另一方完成。`,
    )
    await loadWorkspace()
  }

  async function handleConfirmPaymentAck() {
    if (!activeContract || !paymentAckReason.trim()) {
      return
    }
    await contractMockService.acknowledgePaymentRisk(activeContract.contractId, paymentAckReason)
    emitTelemetry('payment_risk_acknowledged', { contractId: activeContract.contractId })
    setShowPaymentAckModal(false)
    setStatusMessage('已記錄高風險付款確認。')
    await loadWorkspace()
  }

  async function handleRiskScan() {
    if (!activeContract) return
    setIsRiskScanning(true)
    setRiskScanError(null)
    performance.mark('risk-scan-start')
    try {
      const result = await scanContractRisks(activeContract.contractId)
      emitTelemetry('risk_scan_complete', {
        contractId: activeContract.contractId,
        clauseCount: result.clauseFindings.length,
        quoteCount: result.quoteFindings.length,
      })
      performance.mark('risk-scan-end')
      try {
        performance.measure('risk-scan-response', 'risk-scan-start', 'risk-scan-end')
      } catch {
        // ignore
      }
    } catch (err) {
      setRiskScanError(err instanceof Error ? err.message : '掃描失敗，請重試。')
    } finally {
      setIsRiskScanning(false)
    }
    await loadWorkspace()
  }

  async function handleUploadEvidence(type: EvidenceType) {
    if (!workspace) return
    const newItem = await uploadEvidence(workspace.case.caseId, {
      type,
      uploaderId: workspace.case.ownerId,
      visibleToCaseRoles: true,
      canEdit: true,
      canDelete: true,
      retentionUntil: new Date(Date.now() + 7 * 365.25 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    })
    setEvidenceItems((prev) => [...prev, newItem])
  }

  async function handleDeleteEvidence(evidenceId: string) {
    if (!workspace) return
    await deleteEvidence(evidenceId, workspace.case.ownerId, workspace.case.ownerId)
    setEvidenceItems((prev) => prev.filter((item) => item.evidenceId !== evidenceId))
  }

  async function handleGenerateBundle() {
    if (!workspace) return
    setIsBundleGenerating(true)
    try {
      const bundle = await generateEvidenceBundle(workspace.case.caseId)
      emitTelemetry('evidence_bundle_generated', { caseId: workspace.case.caseId })
      setEvidenceBundle(bundle)
    } finally {
      setIsBundleGenerating(false)
    }
  }

  function handleReminderAction(reminderId: string) {
    emitTelemetry('reminder_actioned', { reminderId })
    setStatusMessage(`提醒 ${reminderId} 已標記為已跟進。`)
  }

  async function handleAddVariationOrder(order: Parameters<typeof contractMockService.addVariationOrder>[1]) {
    if (!activeContract) return
    await contractMockService.addVariationOrder(activeContract.contractId, order)
    await loadWorkspace()
  }

  return (
    <section className="contract-page" data-testid="contract-management-page">
      <header className="contract-head">
        <p className="contract-kicker">CONTRACT OPERATIONS</p>
        <h2 className="contract-title"><span>{resolveMessage('contractManagementTitle', runtimeState.locale, 'ui')}</span></h2>
        <p className="contract-subtitle">{resolveMessage('contractManagementIntro', runtimeState.locale, 'ui')}</p>
      </header>

      {isReviewer ? (
        <>
          <ReviewerModeBanner roleType={runtimeState.roleType as 'legal' | 'consultant'} />
          <ReviewerSummaryPanel
            clauseFindings={workspace?.clauseFindings ?? []}
            quoteFindings={workspace?.quoteFindings ?? []}
            evidenceItems={evidenceItems}
          />
        </>
      ) : (
        <>
          {error ? <p className="cm-error">{error}</p> : null}
          {statusMessage ? <p className="cm-status">{statusMessage}</p> : null}

          <dl className="contract-meta">
            <div>
              <dt>Case ID</dt>
              <dd>{activeCase?.caseId ?? CONTRACT_MANAGEMENT_DEFAULT_CASE_ID}</dd>
            </div>
            <div>
              <dt>Title</dt>
              <dd>{activeCase?.title ?? '-'}</dd>
            </div>
            <div>
              <dt>Contract Status</dt>
              <dd>{loading ? 'loading' : activeContract?.status ?? resolveMessage('contractManagementDraftStatus', runtimeState.locale, 'ui')}</dd>
            </div>
            <div>
              <dt>Open Findings</dt>
              <dd>{(workspace?.clauseFindings ?? []).length}</dd>
            </div>
          </dl>

          {workspace?.structureAlert ? <StructureSafetyAlertCard alert={workspace.structureAlert} /> : null}

          <ContractDraftForm
            scopeItems={scopeItems}
            paymentMilestones={paymentMilestones}
            insuranceText={insuranceText}
            warrantyMonths={warrantyMonths}
            disputePathText={disputePathText}
            materialSpecs={materialSpecs}
            missingClauses={requiredClauseState.missing}
            onInsuranceChange={setInsuranceText}
            onWarrantyChange={setWarrantyMonths}
            onDisputePathChange={setDisputePathText}
            onMaterialSpecsChange={setMaterialSpecs}
            onSave={handleSaveDraft}
          />

          <VariationOrderPanel
            orders={workspace?.variationOrders ?? []}
            onAdd={handleAddVariationOrder}
          />

          <SignatureStatusCard signatures={signatures} onSign={handleSign} />

          <PaymentRiskAckModal
            open={showPaymentAckModal}
            reason={paymentAckReason}
            onReasonChange={setPaymentAckReason}
            onConfirm={() => void handleConfirmPaymentAck()}
            onCancel={() => setShowPaymentAckModal(false)}
          />

          <RiskFindingsPanel
            clauseFindings={workspace?.clauseFindings ?? []}
            quoteFindings={workspace?.quoteFindings ?? []}
            scanning={isRiskScanning}
            scanError={riskScanError}
            onScan={() => void handleRiskScan()}
          />

          <DelayThresholdControl
            thresholdDays={delayThresholdDays}
            onThresholdChange={setDelayThresholdDays}
          />

          <ProgressLegalReminderPanel
            reminders={workspace?.reminders ?? []}
            delayThresholdDays={delayThresholdDays}
            onReminderAction={handleReminderAction}
          />

          <EvidenceManagerPanel
            evidenceItems={evidenceItems}
            canUpload={true}
            onUpload={(type) => void handleUploadEvidence(type)}
            onDelete={(id) => void handleDeleteEvidence(id)}
          />

          <EvidenceBundlePanel
            bundle={evidenceBundle}
            generating={isBundleGenerating}
            onGenerate={() => void handleGenerateBundle()}
          />
        </>
      )}

      <div className="cm-card">
        <LegalDisclaimer />
      </div>
    </section>
  )
}