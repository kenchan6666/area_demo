import type { DisputeCase } from '../types/payments.types'

export function DisputeTimeline({ disputes }: { disputes: DisputeCase[] }) {
  return (
    <section>
      <h4>Dispute Timeline</h4>
      <ul>
        {disputes.map((item) => (
          <li key={item.id}>
            {item.reasonCategory}: {item.status}
          </li>
        ))}
      </ul>
    </section>
  )
}
