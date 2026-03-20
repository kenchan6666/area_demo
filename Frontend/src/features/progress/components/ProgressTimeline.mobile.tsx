const progressItems = [
  { stage: 'Demolition', status: 'Completed', note: 'Signed off by owner' },
  { stage: 'Electrical rough-in', status: 'Warning', note: '3-day delay flagged' },
  { stage: 'Finish carpentry', status: 'Planned', note: 'Awaiting material delivery' },
]

export function ProgressTimelineMobile() {
  return (
    <section className="portal-card progress-mobile-timeline" data-testid="progress-mobile-timeline">
      <h3>Progress Timeline</h3>
      <div className="mobile-timeline-list">
        {progressItems.map((item) => (
          <article key={item.stage} className="timeline-card">
            <strong>{item.stage}</strong>
            <span className="status-pill warning">{item.status}</span>
            <p>{item.note}</p>
          </article>
        ))}
      </div>
    </section>
  )
}