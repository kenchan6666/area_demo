import type { EvidenceItemRecord } from '../types'

export type DisputeEvidenceFixture = {
  metadata: {
    appliedVersion: 'v1'
    generatedAt: string
  }
  disputeId: string
  evidenceItems: EvidenceItemRecord[]
}

export const DISPUTE_EVIDENCE_FIXTURE: DisputeEvidenceFixture = {
  metadata: {
    appliedVersion: 'v1',
    generatedAt: '2026-03-30T10:00:00+08:00',
  },
  disputeId: 'dispute-hk-001',
  evidenceItems: [
    {
      evidenceId: 'evidence-1',
      type: 'contract',
      uploaderId: 'owner-hk-001',
      visibleToCaseRoles: true,
      canEdit: true,
      canDelete: true,
      retentionUntil: '2033-03-30',
    },
    {
      evidenceId: 'evidence-2',
      type: 'chat_log',
      uploaderId: 'contractor-hk-001',
      visibleToCaseRoles: true,
      canEdit: false,
      canDelete: false,
      retentionUntil: '2033-03-30',
    },
  ],
}