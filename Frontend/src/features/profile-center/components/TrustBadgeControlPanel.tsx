type TrustBadgeControlPanelProps = {
  onRequestOverride: () => Promise<void>
  onConfirmOverride: () => Promise<void>
}

export function TrustBadgeControlPanel({ onRequestOverride, onConfirmOverride }: TrustBadgeControlPanelProps) {
  return (
    <section className="portal-card" aria-label="Trust badge control panel">
      <h3>Trust Badge Controls</h3>
      <p style={{ margin: '0 0 14px', fontSize: '0.82rem', color: 'var(--t-500)' }}>
        Dual-admin confirmation required. Request must be approved by a second administrator.
      </p>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button type="button" className="export-cta" onClick={() => void onRequestOverride()}>
          Request Trust Override
        </button>
        <button type="button" className="export-cta" onClick={() => void onConfirmOverride()}>
          Confirm Trust Override
        </button>
      </div>
    </section>
  )
}