import { appendAuditEvent } from './auditTrail'
import { canManageEvidence, canViewEvidence } from './permissionPolicy'
import { DISPUTE_EVIDENCE_FIXTURE } from '../mock/disputeEvidence.fixture'
import type { EvidenceBundleRecord, EvidenceItemRecord } from '../types'

let evidenceState: EvidenceItemRecord[] = structuredClone(DISPUTE_EVIDENCE_FIXTURE.evidenceItems)

export async function listEvidence(disputeId: string, isCaseRelatedRole = true) {
  if (!canViewEvidence(isCaseRelatedRole)) {
    return []
  }
  return evidenceState.filter(() => Boolean(disputeId))
}

export async function uploadEvidence(disputeId: string, evidence: Omit<EvidenceItemRecord, 'evidenceId'>) {
  const item: EvidenceItemRecord = {
    ...evidence,
    evidenceId: `evidence-${evidenceState.length + 1}`,
  }
  evidenceState = [...evidenceState, item]
  appendAuditEvent({
    caseId: disputeId,
    actorId: evidence.uploaderId,
    actionType: 'upload_evidence',
    actionDetail: `Uploaded ${evidence.type}`,
    occurredAt: new Date().toISOString(),
  })
  return item
}

export async function deleteEvidence(evidenceId: string, actorId: string, ownerId: string) {
  const target = evidenceState.find((item) => item.evidenceId === evidenceId)
  if (!target || !canManageEvidence(actorId, target.uploaderId, ownerId)) {
    return { success: false, errorCode: 'forbidden' as const }
  }
  evidenceState = evidenceState.filter((item) => item.evidenceId !== evidenceId)
  appendAuditEvent({
    caseId: DISPUTE_EVIDENCE_FIXTURE.disputeId,
    actorId,
    actionType: 'delete_evidence',
    actionDetail: `Deleted ${evidenceId}`,
    occurredAt: new Date().toISOString(),
  })
  return { success: true, errorCode: null }
}

export async function generateEvidenceBundle(disputeId: string): Promise<EvidenceBundleRecord> {
  const evidenceCountByType = evidenceState.reduce<Record<string, number>>((accumulator, item) => {
    accumulator[item.type] = (accumulator[item.type] ?? 0) + 1
    return accumulator
  }, {})
  const bundle: EvidenceBundleRecord = {
    bundleId: `bundle-${disputeId}`,
    generatedAt: new Date().toISOString(),
    summary: {
      caseTitle: '九龍灣單位翻新合約',
      disputeStage: 'negotiation',
      evidenceCountByType,
      timelineEntries: [
        { date: '2026-03-28', event: '簽署合約草稿' },
        { date: '2026-03-30', event: '整理證據包摘要' },
      ],
    },
    exportStatus: 'ready',
  }
  appendAuditEvent({
    caseId: disputeId,
    actorId: 'owner-hk-001',
    actionType: 'generate_bundle',
    actionDetail: 'Generated evidence bundle summary',
    occurredAt: bundle.generatedAt,
  })
  return bundle
}