import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { AcceptanceMilestone } from '../types/timeline'

export function AcceptanceMilestonePanel({ milestones }: { milestones: AcceptanceMilestone[] }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card">
      <h3>{resolveMessage('progressAcceptanceMilestoneTitle', locale, 'ui')}</h3>
      <ul className="simple-list">
        {milestones.map((milestone) => (
          <li key={milestone.milestoneId}>
            {milestone.title} · {milestone.acceptanceStatus} · {resolveMessage('progressAcceptanceMilestoneLinked', locale, 'ui')}{milestone.linkedItemCodes.join(', ')}
          </li>
        ))}
      </ul>
    </section>
  )
}
