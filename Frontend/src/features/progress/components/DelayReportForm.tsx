import { useState } from 'react'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

export function DelayReportForm({ onReport }: { onReport: (itemCode: string, reason: string) => void }) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [itemCode, setItemCode] = useState('painting')
  const [reason, setReason] = useState('雨天導致工序順延')

  return (
    <section className="portal-card">
      <h3>{resolveMessage('progressDelayTitle', locale, 'ui')}</h3>
      <label>
        {resolveMessage('progressCheckInItemCode', locale, 'ui')}
        <input value={itemCode} onChange={(event) => setItemCode(event.target.value)} />
      </label>
      <label>
        {resolveMessage('progressDelayReason', locale, 'ui')}
        <input value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <button type="button" className="budget-cta" onClick={() => onReport(itemCode, reason)}>
        {resolveMessage('progressDelaySubmit', locale, 'ui')}
      </button>
    </section>
  )
}
