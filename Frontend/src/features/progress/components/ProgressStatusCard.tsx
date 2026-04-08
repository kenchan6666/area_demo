import { useUiStore } from '../../../app/store'
import { resolveFeatureCatalogMessage } from '../../../i18n/featureCatalog'
import type { OwnerProgressFixture } from '../../dashboard/ownerFixtures'

type ProgressStatusCardProps = {
  progress: OwnerProgressFixture
}

export function ProgressStatusCard({ progress }: ProgressStatusCardProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <article className="portal-card" data-testid="owner-progress-card">
      <h3>{resolveFeatureCatalogMessage('progressCardTitle', locale)}</h3>
      <p>
        {resolveFeatureCatalogMessage('progressDelaySummary', locale)
          .replace('{phase}', progress.phaseLabel)
          .replace('{days}', String(progress.delayedDays))}
      </p>
      <div className="status-row">
        <span className="status-pill warning">{resolveFeatureCatalogMessage('progressDelayWarning', locale)}</span>
        <span className="metric">{progress.milestoneLabel}</span>
      </div>
    </article>
  )
}
