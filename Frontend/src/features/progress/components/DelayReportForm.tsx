import { useState } from 'react'

export function DelayReportForm({ onReport }: { onReport: (itemCode: string, reason: string) => void }) {
  const [itemCode, setItemCode] = useState('painting')
  const [reason, setReason] = useState('雨天導致工序順延')

  return (
    <section className="portal-card">
      <h3>延誤報備</h3>
      <label>
        工序代碼
        <input value={itemCode} onChange={(event) => setItemCode(event.target.value)} />
      </label>
      <label>
        原因
        <input value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <button type="button" className="budget-cta" onClick={() => onReport(itemCode, reason)}>
        提交報備
      </button>
    </section>
  )
}
