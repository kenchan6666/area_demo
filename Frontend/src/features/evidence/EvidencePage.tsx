import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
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
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const contractArtifacts = selectEvidenceByType(EVIDENCE_FIXTURES, 'contract')
  const chatArtifacts = selectEvidenceByType(EVIDENCE_FIXTURES, 'chat_record')
  const primaryContract = contractArtifacts[0] ?? EVIDENCE_FIXTURES[0]
  const primaryContractVM = selectEvidenceViewModel(primaryContract)

  return (
    <div className="evidence-page" data-testid="evidence-page">
      <header className="evidence-header">
        <h2>{resolveMessage('evidencePageTitle', locale, 'ui')}</h2>
        <p>{resolveMessage('evidencePageIntro', locale, 'ui')}</p>
      </header>

      <section className="evidence-section">
        <h3>{resolveMessage('evidenceContractSection', locale, 'ui')}</h3>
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
        <h3>{resolveMessage('evidenceChatIntegritySection', locale, 'ui')}</h3>
        {chatArtifacts.map((artifact) => {
          const vm = selectEvidenceViewModel(artifact)
          return (
            <ChatIntegrityRow
              key={artifact.id}
              viewModel={vm}
              senderLabel={resolveMessage('evidenceOwnerLabel', locale, 'ui')}
              messagePreview={resolveMessage('evidenceProtectedChatPreview', locale, 'ui')}
            />
          )
        })}
        {chatArtifacts.length === 0 && (
          <p className="evidence-empty">{resolveMessage('evidenceNoChatRecords', locale, 'ui')}</p>
        )}
      </section>

      <section className="evidence-section">
        <h3>{resolveMessage('evidenceExportSection', locale, 'ui')}</h3>
        <EvidenceExportActions viewModel={primaryContractVM} />
      </section>
    </div>
  )
}
