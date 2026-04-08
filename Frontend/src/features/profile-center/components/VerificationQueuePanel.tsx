import type { VerificationCase } from '../types/profileCenter.types'

type VerificationQueuePanelProps = {
  cases: VerificationCase[]
}

export function VerificationQueuePanel({ cases }: VerificationQueuePanelProps) {
  return (
    <section className="portal-card" aria-label="Verification queue panel">
      <h3>Verification Queue</h3>
      {cases.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--t-500)', fontSize: '0.82rem' }}>No cases in queue.</p>
      ) : (
        <div className="mobile-scroll-region">
          <table>
            <thead>
              <tr>
                <th>Case Type</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((item) => (
                <tr key={item.id}>
                  <td style={{ textTransform: 'capitalize' }}>{item.caseType}</td>
                  <td style={{ fontWeight: 500 }}>{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}