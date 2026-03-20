import { recordUxSignal } from '../../../services/performanceTelemetry'
import type { EvidenceViewModel } from '../evidenceModel'

type EvidenceExportActionsProps = {
  viewModel: EvidenceViewModel
}

export function EvidenceExportActions({ viewModel }: EvidenceExportActionsProps) {
  const { artifact, retentionLabel } = viewModel
  const canExport = artifact.exportStatus === 'available'

  function handleExport() {
    recordUxSignal('evidence_export_requested', {
      artifactId: artifact.id,
      artifactType: artifact.artifactType,
    })
  }

  return (
    <div className="evidence-export-actions" data-testid="evidence-export-actions">
      <button
        className="export-cta"
        onClick={handleExport}
        disabled={!canExport}
        data-testid="export-cta"
        aria-label="Export evidence"
      >
        {artifact.exportStatus === 'queued' ? 'Export Queued…' : 'Export Evidence'}
      </button>
      <span className="retention-label" data-testid="retention-label">
        {retentionLabel}
      </span>
    </div>
  )
}
