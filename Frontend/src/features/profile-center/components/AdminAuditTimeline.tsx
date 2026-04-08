import type { AuditEvent } from '../types/profileCenter.types'

type AdminAuditTimelineProps = {
  events: AuditEvent[]
}

export function AdminAuditTimeline({ events }: AdminAuditTimelineProps) {
  const displayEvents = events.slice(-8).reverse()
  return (
    <section className="portal-card" aria-label="Admin audit timeline">
      <h3>Audit Timeline</h3>
      {displayEvents.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--t-500)', fontSize: '0.82rem' }}>No audit events recorded.</p>
      ) : (
        <div style={{ display: 'grid', gap: '6px' }}>
          {displayEvents.map((event) => (
            <div
              key={event.id}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                gap: '4px 10px',
                padding: '8px 10px',
                border: '1px solid var(--b-default)',
                borderRadius: '6px',
                background: 'var(--s-subtle)',
              }}
            >
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--t-900)', gridColumn: '1 / -1' }}>
                {event.actionType}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--t-500)' }}>{event.targetType}</span>
              <span style={{ fontSize: '0.72rem', color: 'var(--t-500)', textAlign: 'right' }}>{event.targetId}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}