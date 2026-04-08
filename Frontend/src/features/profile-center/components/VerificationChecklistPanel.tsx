import type { VerificationCase } from '../types/profileCenter.types'

type VerificationChecklistPanelProps = {
  cases: VerificationCase[]
}

const STATUS_COLORS: Record<string, string> = {
  escalated: 'var(--risk-critical)',
  resubmission_required: 'var(--risk-warning)',
  approved: 'var(--risk-safe)',
  pending_review: 'var(--t-700)',
  submitted: 'var(--t-700)',
}

export function VerificationChecklistPanel({ cases }: VerificationChecklistPanelProps) {
  return (
    <section className="portal-card" aria-label="Verification checklist panel">
      <h3>Verification Cases</h3>
      {cases.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--t-500)', fontSize: '0.82rem' }}>No verification cases open.</p>
      ) : (
        <div className="mobile-scroll-region">
          <table>
            <thead>
              <tr>
                <th>Type / Status</th>
                <th>Escalation Due</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((item) => (
                <tr key={item.id}>
                  <td style={{ fontWeight: 600, color: STATUS_COLORS[item.status] ?? 'var(--t-700)' }}>
                    <strong>{item.caseType}</strong>: {item.status}
                  </td>
                  <td style={{ color: 'var(--t-500)', fontSize: '0.78rem' }}>{item.escalationDueAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}