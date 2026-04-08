import { Fragment } from 'react'

import type { LinkedOperationalRecord } from '../types/profileCenter.types'

type LinkedRecordsPanelProps = {
  records: LinkedOperationalRecord[]
}

export function LinkedRecordsPanel({ records }: LinkedRecordsPanelProps) {
  return (
    <section className="portal-card" aria-label="Linked records panel">
      <h3>Linked Platform Records</h3>
      {records.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--t-500)', fontSize: '0.82rem' }}>No linked records available.</p>
      ) : (
        <dl style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '6px 12px', margin: 0 }}>
          {records.map((record) => (
            <Fragment key={record.id}>
              <dt
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'var(--t-500)',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {record.sourceType}
              </dt>
              <dd style={{ margin: 0, fontSize: '0.82rem', color: 'var(--t-900)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {record.summary}
                <span className="status-pill">{record.status}</span>
              </dd>
            </Fragment>
          ))}
        </dl>
      )}
    </section>
  )
}