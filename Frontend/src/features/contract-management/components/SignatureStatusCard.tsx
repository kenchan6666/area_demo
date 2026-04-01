import type { SignatureRecord } from '../types'

type SignatureStatusCardProps = {
  signatures: SignatureRecord[]
  onSign: (partyRole: 'owner' | 'contractor') => void
}

export function SignatureStatusCard({ signatures, onSign }: SignatureStatusCardProps) {
  return (
    <section className="cm-card" aria-label="簽署狀態區">
      <h3>簽署狀態</h3>
      <ul className="cm-list">
        {signatures.map((signature) => (
          <li key={signature.partyRole}>
            <strong>{signature.partyRole}</strong>: {signature.signed ? `已簽署 (${signature.signedAt})` : '未簽署'}
            {!signature.signed ? (
              <div className="cm-actions">
                <button type="button" onClick={() => onSign(signature.partyRole)}>
                  以 {signature.partyRole} 身分簽署
                </button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
