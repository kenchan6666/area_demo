import { useEffect, useState } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage, resolvePaymentMethodLabel, resolvePaymentStatusLabel } from '../../i18n/messages'
import { listPaymentAttempts } from './services/paymentMockService'
import { getPaymentEvidenceTimeline } from './services/exportMockService'
import { PaymentTimelineTable } from './components/PaymentTimelineTable'

export function PaymentHistoryPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid' | 'failed'>('all')
  const [attempts, setAttempts] = useState<Awaited<ReturnType<typeof listPaymentAttempts>>['attempts']>([])
  const [timelineRows] = useState(getPaymentEvidenceTimeline('proj-hk-001').timeline)

  useEffect(() => {
    listPaymentAttempts('proj-hk-001', statusFilter === 'all' ? undefined : { status: statusFilter })
      .then((result) => setAttempts(result.attempts))
      .catch(() => setAttempts([]))
  }, [statusFilter])

  return (
    <section className="portal-card" data-testid="payment-history-page">
      <h3>{resolveMessage('paymentsHistoryTitle', locale, 'ui')}</h3>
      <label htmlFor="payment-status-filter">{resolveMessage('paymentsStatusFilterLabel', locale, 'ui')}</label>
      <select
        id="payment-status-filter"
        value={statusFilter}
        onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
      >
        <option value="all">{resolveMessage('paymentsFilterAll', locale, 'ui')}</option>
        <option value="pending">{resolveMessage('paymentsReleasePending', locale, 'ui')}</option>
        <option value="paid">{resolveMessage('paymentsReleasePaid', locale, 'ui')}</option>
        <option value="failed">{resolveMessage('paymentsReleaseFailed', locale, 'ui')}</option>
      </select>
      <ul>
        {attempts.map((attempt) => (
          <li key={attempt.id}>
            {resolvePaymentMethodLabel(attempt.method, locale)}: {resolvePaymentStatusLabel(attempt.status, locale)} (HKD {attempt.requestedAmount})
          </li>
        ))}
      </ul>
      <PaymentTimelineTable items={timelineRows} />
    </section>
  )
}
