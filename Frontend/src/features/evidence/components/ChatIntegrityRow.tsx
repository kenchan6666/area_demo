import type { EvidenceViewModel } from '../evidenceModel'
import { TamperProofBadge } from './TamperProofBadge'

type ChatIntegrityRowProps = {
  viewModel: EvidenceViewModel
  senderLabel: string
  messagePreview: string
}

export function ChatIntegrityRow({
  viewModel,
  senderLabel,
  messagePreview,
}: ChatIntegrityRowProps) {
  return (
    <div className="chat-integrity-row" data-testid="chat-integrity-row">
      <div className="chat-row-content">
        <span className="chat-sender" data-testid="chat-sender">
          {senderLabel}
        </span>
        <span className="chat-preview" data-testid="chat-preview">
          {messagePreview}
        </span>
      </div>
      <TamperProofBadge viewModel={viewModel} />
    </div>
  )
}
