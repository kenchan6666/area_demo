import { useState } from 'react'

import type { EvidenceViewModel } from '../evidenceModel'
import { EvidenceMetadataPanel } from './EvidenceMetadataPanel'

type TamperProofBadgeProps = {
  viewModel: EvidenceViewModel
}

export function TamperProofBadge({ viewModel }: TamperProofBadgeProps) {
  const [expanded, setExpanded] = useState(false)

  if (!viewModel.isTamperProof) return null

  return (
    <div className="tamper-proof-badge" data-testid="tamper-proof-badge">
      <button
        className="badge-trigger"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-label="Show tamper-proof evidence details"
        data-testid="tamper-proof-badge-trigger"
      >
        ✓ Tamper-Proof
      </button>
      {expanded && <EvidenceMetadataPanel viewModel={viewModel} />}
    </div>
  )
}
