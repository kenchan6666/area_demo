import type { EvidenceViewModel } from '../evidenceModel'

type EvidenceMetadataPanelProps = {
  viewModel: EvidenceViewModel
}

export function EvidenceMetadataPanel({ viewModel }: EvidenceMetadataPanelProps) {
  const { artifact, hashDisplay, timestampDisplay } = viewModel

  return (
    <section
      className="evidence-metadata-panel"
      data-testid="evidence-metadata-panel"
      aria-label="Evidence metadata"
    >
      <dl>
        <dt>Integrity Hash</dt>
        <dd data-testid="integrity-hash">{hashDisplay}</dd>

        <dt>Authoritative Timestamp</dt>
        <dd data-testid="authoritative-timestamp">{timestampDisplay}</dd>

        <dt>Admissibility</dt>
        <dd data-testid="admissibility-state">
          {artifact.admissibilityFlag ? 'Admissible' : 'Not Admissible'}
        </dd>

        {artifact.retentionUntil && (
          <>
            <dt>Retention Until</dt>
            <dd data-testid="retention-date">{artifact.retentionUntil}</dd>
          </>
        )}
      </dl>
    </section>
  )
}
