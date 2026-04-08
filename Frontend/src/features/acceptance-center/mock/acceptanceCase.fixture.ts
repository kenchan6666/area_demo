import type {
  AcceptanceCaseRecord,
  AcceptanceSignatureRecord,
  RetentionRecord,
} from '../types/acceptanceCenter.types'

export const ACCEPTANCE_CASE_FIXTURE: AcceptanceCaseRecord = {
  acceptanceCaseId: 'accept-case-hk-001',
  projectId: 'proj-hk-001',
  status: 'inspection_in_progress',
  requestedByContractorAt: '2026-04-01T09:00:00+08:00',
  ownerDecision: null,
  decisionAt: null,
  finalSignOffAt: null,
  immutableAfterSignOff: false,
  createdAt: '2026-03-31T10:00:00+08:00',
  updatedAt: '2026-04-01T09:00:00+08:00',
}

export const ACCEPTANCE_SIGNATURES_FIXTURE: AcceptanceSignatureRecord[] = []

export const RETENTION_RECORD_FIXTURE: RetentionRecord = {
  retentionId: 'ret-001',
  acceptanceCaseId: 'accept-case-hk-001',
  finalPaymentAmount: 120000,
  retentionHeldAmount: 20000,
  retentionReleasedAmount: 0,
  releaseState: 'blocked',
  blockedReason: 'acceptance_required_for_payment',
}
