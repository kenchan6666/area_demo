type ProfileCompletenessCardProps = {
  overallPercent: number
  missingItems: string[]
}

export function ProfileCompletenessCard({ overallPercent, missingItems }: ProfileCompletenessCardProps) {
  return (
    <section className="portal-card" aria-label="Profile completeness summary">
      <h3>Profile Completeness</h3>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
        <p
          data-testid="profile-overall-completeness"
          style={{ margin: 0, fontWeight: 700, fontSize: '1.2rem', color: 'var(--t-900)', minWidth: '50px' }}
        >
          {overallPercent}%
        </p>
        <div
          style={{
            flex: 1,
            height: '5px',
            background: 'var(--s-dim)',
            borderRadius: '3px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${overallPercent}%`,
              height: '100%',
              background: overallPercent === 100 ? 'var(--risk-safe)' : 'var(--t-700)',
              borderRadius: '3px',
              transition: 'width 400ms ease',
            }}
          />
        </div>
      </div>
      {missingItems.length > 0 ? (
        <div>
          <p
            style={{
              margin: '0 0 8px',
              fontSize: '0.62rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'var(--t-500)',
            }}
          >
            Missing items
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {missingItems.map((item) => (
              <span key={item} className="status-pill">
                {item}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--risk-safe)' }}>All required items complete</p>
      )}
    </section>
  )
}