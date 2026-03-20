import type { OwnerProgressFixture } from '../../dashboard/ownerFixtures'

type ProgressStatusCardProps = {
  progress: OwnerProgressFixture
}

export function ProgressStatusCard({ progress }: ProgressStatusCardProps) {
  return (
    <article className="portal-card" data-testid="owner-progress-card">
      <h3>Gantt Progress Snapshot</h3>
      <p>
        {progress.phaseLabel} is delayed by {progress.delayedDays} days.
      </p>
      <div className="status-row">
        <span className="status-pill warning">Delay Warning</span>
        <span className="metric">{progress.milestoneLabel}</span>
      </div>
    </article>
  )
}
