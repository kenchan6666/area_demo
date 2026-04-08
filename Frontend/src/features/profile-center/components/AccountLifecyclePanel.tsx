type AccountLifecyclePanelProps = {
  accountStatus: string
  disabled?: boolean
  onRequestDeletion: () => Promise<void>
}

export function AccountLifecyclePanel({ accountStatus, disabled = false, onRequestDeletion }: AccountLifecyclePanelProps) {
  const isSoftDeleted = accountStatus === 'soft_deleted'

  return (
    <section className={`portal-card${isSoftDeleted ? ' is-locked' : ''}`} aria-label="Account lifecycle panel">
      <h3>Account Lifecycle</h3>
      {isSoftDeleted ? (
        <div className="risk-banner risk-warning" style={{ marginBottom: '14px' }} role="status">
          <strong>Deletion Requested</strong>
          <p>This account is scheduled for deletion. Data is retained per legal obligations.</p>
        </div>
      ) : null}
      <p data-testid="account-lifecycle-status" style={{ margin: '0 0 16px' }}>Current status: {accountStatus}</p>
      <button
        type="button"
        disabled={disabled}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          minHeight: '32px',
          padding: '0 12px',
          border: `1px solid ${isSoftDeleted ? 'var(--b-default)' : 'var(--risk-critical)'}`,
          borderRadius: '10px',
          background: 'transparent',
          color: isSoftDeleted ? 'var(--t-500)' : 'var(--risk-critical)',
          fontSize: '0.8rem',
          fontWeight: 600,
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
        }}
        onClick={() => void onRequestDeletion()}
      >
        Request Account Deletion
      </button>
    </section>
  )
}