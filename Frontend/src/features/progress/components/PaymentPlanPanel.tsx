import type { PaymentSummary } from '../types/timeline'

export function PaymentPlanPanel({ paymentSummary }: { paymentSummary: PaymentSummary }) {
  return (
    <section className="portal-card">
      <h3>混合付款摘要</h3>
      <p>預付款: {paymentSummary.depositPercent}%</p>
      <ul className="simple-list">
        {paymentSummary.milestones.map((milestone) => (
          <li key={milestone.milestoneId}>
            {milestone.title} · {milestone.amountPercent}% · {milestone.paymentStatus}
          </li>
        ))}
      </ul>
    </section>
  )
}
