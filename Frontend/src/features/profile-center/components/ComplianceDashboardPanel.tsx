type ComplianceDashboardPanelProps = {
  escalatedCount: number
  softDeletedCount: number
  pendingOverrideCount: number
}

export function ComplianceDashboardPanel({
  escalatedCount,
  softDeletedCount,
  pendingOverrideCount,
}: ComplianceDashboardPanelProps) {
  return (
    <section className="portal-card" aria-label="Compliance dashboard panel">
      <h3>Compliance Dashboard</h3>
      <div className="card-grid">
        <div style={{ padding: '12px', border: '1px solid var(--b-default)', borderRadius: '8px', background: 'var(--s-subtle)' }}>
          <span style={{ display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--t-500)', marginBottom: '6px' }}>
            Escalated Cases
          </span>
          <strong style={{ display: 'block', fontSize: '1.4rem', fontWeight: 700, color: escalatedCount > 0 ? 'var(--risk-critical)' : 'var(--t-900)' }}>
            {escalatedCount}
          </strong>
        </div>
        <div style={{ padding: '12px', border: '1px solid var(--b-default)', borderRadius: '8px', background: 'var(--s-subtle)' }}>
          <span style={{ display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--t-500)', marginBottom: '6px' }}>
            Soft-Deleted Accounts
          </span>
          <strong style={{ display: 'block', fontSize: '1.4rem', fontWeight: 700, color: 'var(--t-900)' }}>
            {softDeletedCount}
          </strong>
        </div>
        <div style={{ padding: '12px', border: '1px solid var(--b-default)', borderRadius: '8px', background: 'var(--s-subtle)' }}>
          <span style={{ display: 'block', fontSize: '0.6rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--t-500)', marginBottom: '6px' }}>
            Pending Overrides
          </span>
          <strong style={{ display: 'block', fontSize: '1.4rem', fontWeight: 700, color: pendingOverrideCount > 0 ? 'var(--risk-warning)' : 'var(--t-900)' }}>
            {pendingOverrideCount}
          </strong>
        </div>
      </div>
    </section>
  )
}