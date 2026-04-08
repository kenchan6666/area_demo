type AccountStatusActionsPanelProps = {
  onSuspend: () => Promise<void>
  onActivate: () => Promise<void>
}

export function AccountStatusActionsPanel({ onSuspend, onActivate }: AccountStatusActionsPanelProps) {
  return (
    <section className="portal-card" aria-label="Account status actions panel">
      <h3>Account Status Actions</h3>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '32px',
            padding: '0 12px',
            border: '1px solid var(--risk-critical)',
            borderRadius: '10px',
            background: 'transparent',
            color: 'var(--risk-critical)',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
          onClick={() => void onSuspend()}
        >
          Suspend Selected User
        </button>
        <button
          type="button"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            minHeight: '32px',
            padding: '0 12px',
            border: '1px solid var(--risk-safe)',
            borderRadius: '10px',
            background: 'transparent',
            color: 'var(--risk-safe)',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
          onClick={() => void onActivate()}
        >
          Activate Selected User
        </button>
      </div>
    </section>
  )
}