import { useUiStore } from '../../../app/store'
import { resolveMessage, resolvePaymentStageLabel, resolvePaymentStatusLabel } from '../../../i18n/messages'
import type { PaymentMilestone } from '../types/payments.types'

export function MilestoneScheduleTable({ milestones }: { milestones: PaymentMilestone[] }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <table>
      <thead>
        <tr>
          <th>{resolveMessage('paymentsStageHeader', locale, 'ui')}</th>
          <th>{resolveMessage('paymentsAmountHeader', locale, 'ui')}</th>
          <th>{resolveMessage('paymentsStatusHeader', locale, 'ui')}</th>
        </tr>
      </thead>
      <tbody>
        {milestones.map((item) => (
          <tr key={item.id}>
            <td>{resolvePaymentStageLabel(item.stageCode, item.stageLabel, locale)}</td>
            <td>{item.amount}</td>
            <td>{resolvePaymentStatusLabel(item.releaseStatus, locale)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
