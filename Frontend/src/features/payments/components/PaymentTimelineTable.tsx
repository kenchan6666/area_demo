import { useUiStore } from '../../../app/store'
import { resolveMessage, resolvePaymentActorRoleLabel, resolvePaymentEvidenceTypeLabel } from '../../../i18n/messages'
import type { PaymentEvidence } from '../types/payments.types'

export function PaymentTimelineTable({ items }: { items: PaymentEvidence[] }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  return (
    <table>
      <thead>
        <tr>
          <th>{resolveMessage('paymentsTimelineTypeHeader', locale, 'ui')}</th>
          <th>{resolveMessage('paymentsTimelineActorHeader', locale, 'ui')}</th>
          <th>{resolveMessage('paymentsTimelineCreatedHeader', locale, 'ui')}</th>
          <th>{resolveMessage('paymentsTimelineRetentionHeader', locale, 'ui')}</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td>{resolvePaymentEvidenceTypeLabel(item.evidenceType, locale)}</td>
            <td>{resolvePaymentActorRoleLabel(item.actorRole, locale)}</td>
            <td>{item.createdAt}</td>
            <td>{item.retentionUntil}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
