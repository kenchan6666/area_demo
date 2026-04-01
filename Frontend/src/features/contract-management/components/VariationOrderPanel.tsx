import { useState } from 'react'

import type { VariationOrderRecord } from '../types'

type VariationOrderPanelProps = {
  orders: VariationOrderRecord[]
  onAdd: (order: Omit<VariationOrderRecord, 'orderId' | 'createdAt' | 'contractId'>) => void
}

export function VariationOrderPanel({ orders, onAdd }: VariationOrderPanelProps) {
  const [type, setType] = useState<'addition' | 'reduction'>('addition')
  const [description, setDescription] = useState('')
  const [amountHKD, setAmountHKD] = useState(0)

  function handleSubmit() {
    if (!description.trim() || amountHKD <= 0) {
      return
    }
    onAdd({ type, description, amountHKD, approvedBy: 'pending' })
    setDescription('')
    setAmountHKD(0)
  }

  return (
    <section className="cm-card" data-testid="variation-order-panel" aria-label="後加後減工程記錄">
      <h3>後加／後減工程</h3>

      {orders.length ? (
        <ul className="cm-list">
          {orders.map((order) => (
            <li key={order.orderId}>
              [{order.type === 'addition' ? '後加' : '後減'}] {order.description} — HKD {order.amountHKD.toLocaleString()} （{order.approvedBy}）
            </li>
          ))}
        </ul>
      ) : (
        <p className="cm-status">暫無後加或後減工程記錄。</p>
      )}

      <div className="card-grid">
        <label className="cm-field">
          <span>類型</span>
          <select value={type} onChange={(e) => setType(e.target.value as 'addition' | 'reduction')} aria-label="工程變更類型">
            <option value="addition">後加</option>
            <option value="reduction">後減</option>
          </select>
        </label>
        <label className="cm-field">
          <span>描述</span>
          <input value={description} onChange={(e) => setDescription(e.target.value)} aria-label="工程變更描述" />
        </label>
        <label className="cm-field">
          <span>金額（HKD）</span>
          <input type="number" value={amountHKD} min={0} onChange={(e) => setAmountHKD(Number(e.target.value))} aria-label="工程變更金額" />
        </label>
      </div>
      <button type="button" onClick={handleSubmit}>
        新增記錄
      </button>
    </section>
  )
}
