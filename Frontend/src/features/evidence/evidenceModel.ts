import type { EvidenceArtifact } from '../../types/domain'

export type EvidenceViewModel = {
  artifact: EvidenceArtifact
  isTamperProof: boolean
  isSealed: boolean
  retentionLabel: string
  hashDisplay: string
  timestampDisplay: string
}

export const EVIDENCE_FIXTURES: EvidenceArtifact[] = [
  {
    id: 'ev-001',
    artifactType: 'contract',
    projectId: 'proj-001',
    sourceRecordId: 'rec-001',
    integrityHash: 'sha256:a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
    timestamp: '2026-01-15T09:30:00+08:00',
    admissibilityFlag: true,
    retentionUntil: '2033-01-15',
    exportStatus: 'available',
  },
  {
    id: 'ev-002',
    artifactType: 'progress_photo',
    projectId: 'proj-001',
    sourceRecordId: 'rec-002',
    integrityHash: 'sha256:b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3',
    timestamp: '2026-02-10T14:20:00+08:00',
    admissibilityFlag: true,
    retentionUntil: '2033-02-10',
    exportStatus: 'available',
  },
  {
    id: 'ev-003',
    artifactType: 'chat_record',
    projectId: 'proj-001',
    sourceRecordId: 'rec-003',
    integrityHash: 'sha256:c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4',
    timestamp: '2026-03-01T11:45:00+08:00',
    admissibilityFlag: false,
    retentionUntil: '2033-03-01',
    maskingProfileId: 'mask-hkid-phone',
    exportStatus: 'available',
  },
  {
    id: 'ev-004',
    artifactType: 'pdf_export',
    projectId: 'proj-001',
    sourceRecordId: 'rec-004',
    integrityHash: 'sha256:d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5',
    timestamp: '2026-03-15T16:00:00+08:00',
    admissibilityFlag: true,
    retentionUntil: '2033-03-15',
    exportStatus: 'queued',
  },
]

export function selectEvidenceFixtures(): EvidenceArtifact[] {
  return EVIDENCE_FIXTURES
}

export function selectEvidenceByType(
  artifacts: EvidenceArtifact[],
  type: EvidenceArtifact['artifactType'],
): EvidenceArtifact[] {
  return artifacts.filter((a) => a.artifactType === type)
}

function formatTimestampHKT(isoString: string): string {
  try {
    return (
      new Intl.DateTimeFormat('en-GB', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Hong_Kong',
      }).format(new Date(isoString)) + ' HKT'
    )
  } catch {
    return isoString.slice(0, 16).replace('T', ' ') + ' HKT'
  }
}

export function selectEvidenceViewModel(artifact: EvidenceArtifact): EvidenceViewModel {
  const isTamperProof = Boolean(artifact.integrityHash && artifact.timestamp)
  const isSealed = artifact.exportStatus !== 'failed' && isTamperProof
  const hashDisplay = artifact.integrityHash.slice(0, 28) + '…'
  const timestampDisplay = formatTimestampHKT(artifact.timestamp)
  const retentionLabel = `7-year retention — until ${artifact.retentionUntil}`

  return {
    artifact,
    isTamperProof,
    isSealed,
    retentionLabel,
    hashDisplay,
    timestampDisplay,
  }
}
