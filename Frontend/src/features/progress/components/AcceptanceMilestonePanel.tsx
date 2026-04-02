import type { AcceptanceMilestone } from '../types/timeline'

export function AcceptanceMilestonePanel({ milestones }: { milestones: AcceptanceMilestone[] }) {
  return (
    <section className="portal-card">
      <h3>驗收里程碑</h3>
      <ul className="simple-list">
        {milestones.map((milestone) => (
          <li key={milestone.milestoneId}>
            {milestone.title} · {milestone.acceptanceStatus} · 綁定工序: {milestone.linkedItemCodes.join(', ')}
          </li>
        ))}
      </ul>
    </section>
  )
}
