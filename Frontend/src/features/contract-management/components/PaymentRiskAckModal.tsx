type PaymentRiskAckModalProps = {
  open: boolean
  reason: string
  onReasonChange: (value: string) => void
  onConfirm: () => void
  onCancel: () => void
}

export function PaymentRiskAckModal({ open, reason, onReasonChange, onConfirm, onCancel }: PaymentRiskAckModalProps) {
  if (!open) {
    return null
  }

  return (
    <div className="contract-modal" role="dialog" aria-modal="true" aria-labelledby="payment-risk-title">
      <section className="cm-card contract-modal-inner" data-testid="payment-risk-ack-modal">
        <h3 id="payment-risk-title">高風險付款確認</h3>
        <p>首期或累計預付款超過 60%，必須填寫原因後才可繼續簽署。</p>
        <label className="cm-field">
          <span>確認原因</span>
          <textarea value={reason} onChange={(event) => onReasonChange(event.target.value)} aria-label="高風險付款確認原因" />
        </label>
        <div className="status-row">
          <button type="button" onClick={onConfirm}>
            確認風險
          </button>
          <button type="button" onClick={onCancel}>
            取消
          </button>
        </div>
      </section>
    </div>
  )
}
