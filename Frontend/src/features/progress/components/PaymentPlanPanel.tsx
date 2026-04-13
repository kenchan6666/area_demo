import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { PaymentSummary } from '../types/timeline'

export function PaymentPlanPanel({ paymentSummary }: { paymentSummary: PaymentSummary }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <section className="portal-card">
      <h3>{resolveMessage('progressPaymentTitle', locale, 'ui')}</h3>
      <p>{resolveMessage('progressPaymentDeposit', locale, 'ui')}{paymentSummary.depositPercent}%</p>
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
