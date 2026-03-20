import type { EvidenceArtifact, ToolStateRecord } from '../../types/domain'

export type ProtectedRecordState = {
  canEdit: boolean
  canDelete: boolean
  sealReason: string | null
}

/** An evidence artifact is considered sealed when it has a valid integrity hash and is not in failed state. */
export function isEvidenceSealed(artifact: EvidenceArtifact): boolean {
  return artifact.exportStatus !== 'failed' && Boolean(artifact.integrityHash)
}

/** A tool state record is sealed when its status is locked or completed. */
export function isToolStateSealed(record: ToolStateRecord): boolean {
  return record.status === 'locked' || record.status === 'completed'
}

/** Resolve whether edit/delete controls should be exposed for an evidence artifact (FR-033). */
export function resolveRecordProtection(artifact: EvidenceArtifact): ProtectedRecordState {
  if (isEvidenceSealed(artifact)) {
    return {
      canEdit: false,
      canDelete: false,
      sealReason:
        'Record is sealed and tamper-proof. Edit and delete controls are disabled.',
    }
  }

  return {
    canEdit: true,
    canDelete: true,
    sealReason: null,
  }
}

/** Resolve whether edit/delete controls should be exposed for a tool state record. */
export function resolveToolStateProtection(record: ToolStateRecord): ProtectedRecordState {
  if (isToolStateSealed(record)) {
    return {
      canEdit: false,
      canDelete: false,
      sealReason: record.lockReason ?? 'Record is sealed. Edit controls are disabled.',
    }
  }

  return {
    canEdit: true,
    canDelete: true,
    sealReason: null,
  }
}
