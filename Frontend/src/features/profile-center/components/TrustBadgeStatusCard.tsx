import type { TrustBadgeState } from '../types/profileCenter.types'

type TrustBadgeStatusCardProps = {
  trustBadge: TrustBadgeState
}

const BADGE_COLORS: Record<string, string> = {
  verified: 'var(--risk-safe)',
  basic: 'var(--t-700)',
  none: 'var(--t-500)',
}

const VISIBILITY_COLORS: Record<string, string> = {
  visible: 'var(--risk-safe)',
  hidden: 'var(--risk-warning)',
}

export function TrustBadgeStatusCard({ trustBadge }: TrustBadgeStatusCardProps) {
  return (
    <section className="portal-card" aria-label="Trust badge status card">
      <h3>Trust Badge</h3>
      <div className="status-row" style={{ marginTop: '8px' }}>
        <p
          data-testid="trust-badge-level"
          style={{
            margin: 0,
            fontSize: '0.9rem',
            fontWeight: 600,
            color: BADGE_COLORS[trustBadge.badgeLevel] ?? 'var(--t-700)',
          }}
        >
          Level: {trustBadge.badgeLevel}
        </p>
        <span
          className="status-pill"
          style={{
            borderColor: VISIBILITY_COLORS[trustBadge.visibilityStatus] ?? 'currentColor',
            color: VISIBILITY_COLORS[trustBadge.visibilityStatus] ?? 'var(--t-700)',
          }}
        >
          {trustBadge.visibilityStatus}
        </span>
        <span className="status-pill">{trustBadge.eligibilityStatus}</span>
      </div>
      {trustBadge.eligibilityReasons.length > 0 ? (
        <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: 'var(--t-500)' }}>
          {trustBadge.eligibilityReasons.join(' · ')}
        </p>
      ) : null}
    </section>
  )
}