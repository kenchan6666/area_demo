import {
  EVIDENCE_FIXTURES,
  selectEvidenceByType,
  selectEvidenceViewModel,
} from './evidenceModel'
import { AdmissibilityBanner } from './components/AdmissibilityBanner'
import { ChatIntegrityRow } from './components/ChatIntegrityRow'
import { EvidenceExportActions } from './components/EvidenceExportActions'
import { TamperProofBadge } from './components/TamperProofBadge'

export function EvidencePage() {
  const contractArtifacts = selectEvidenceByType(EVIDENCE_FIXTURES, 'contract')
  const chatArtifacts = selectEvidenceByType(EVIDENCE_FIXTURES, 'chat_record')
  const primaryContract = contractArtifacts[0] ?? EVIDENCE_FIXTURES[0]
  const primaryContractVM = selectEvidenceViewModel(primaryContract)

  return (
    <div className="evidence-page" data-testid="evidence-page">
      <header className="evidence-header">
        <h2>Evidence &amp; Compliance</h2>
        <p>Tamper-proof records with retention, masking, and admissibility controls.</p>
      </header>

      <section className="evidence-section">
        <h3>Contract Evidence</h3>
        {contractArtifacts.map((artifact) => {
          const vm = selectEvidenceViewModel(artifact)
          return (
            <div key={artifact.id} className="evidence-card">
              <AdmissibilityBanner
                isAdmissible={artifact.admissibilityFlag}
                artifactType="contract"
              />
              <TamperProofBadge viewModel={vm} />
              <EvidenceExportActions viewModel={vm} />
            </div>
          )
        })}
      </section>

      <section className="evidence-section">
        <h3>Chat Record Integrity</h3>
        {chatArtifacts.map((artifact) => {
          const vm = selectEvidenceViewModel(artifact)
          return (
            <ChatIntegrityRow
              key={artifact.id}
              viewModel={vm}
              senderLabel="Owner"
              messagePreview="[Protected chat record — integrity verified]"
            />
          )
        })}
        {chatArtifacts.length === 0 && (
          <p className="evidence-empty">No chat records found for this project.</p>
        )}
      </section>

      <section className="evidence-section">
        <h3>Export &amp; Retention</h3>
        <EvidenceExportActions viewModel={primaryContractVM} />
      </section>
    </div>
  )
}
