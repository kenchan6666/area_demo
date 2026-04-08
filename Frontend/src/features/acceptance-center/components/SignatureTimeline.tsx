import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { AcceptanceSignatureRecord } from '../types/acceptanceCenter.types'

type Props = {
  signatures: AcceptanceSignatureRecord[]
  onSign: (
    signerRole: 'owner' | 'contractor' | 'inspector' | 'legal_reviewer' | 'admin_finance',
    signerId: string,
    decisionAlignment: AcceptanceSignatureRecord['decisionAlignment'],
  ) => Promise<void>
}

export function SignatureTimeline({ signatures, onSign }: Props) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card" data-testid="signature-timeline">
      <h3>{resolveMessage('acceptanceSignatureTimelineTitle', locale, 'ui')}</h3>
      <button type="button" onClick={() => void onSign('owner', 'owner-001', 'accepted')}>
        {resolveMessage('acceptanceAddOwnerSignoff', locale, 'ui')}
      </button>
      <button type="button" onClick={() => void onSign('admin_finance', 'admin-001', 'override_approval')}>
        {resolveMessage('acceptanceAddAdminApproval', locale, 'ui')}
      </button>
      <ul>
        {signatures.map((signature) => (
          <li key={signature.signatureId}>
            {signature.signerRole} - {signature.decisionAlignment} - {signature.signedAt}
          </li>
        ))}
      </ul>
    </section>
  )
}
