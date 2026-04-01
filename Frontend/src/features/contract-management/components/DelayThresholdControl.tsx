type DelayThresholdControlProps = {
  thresholdDays: number
  onThresholdChange: (value: number) => void
}

export function DelayThresholdControl({ thresholdDays, onThresholdChange }: DelayThresholdControlProps) {
  return (
    <section className="cm-card" aria-label="延誤提醒閾值設定">
      <h3>提醒閾值設定</h3>
      <label className="cm-field">
        <span>延誤提醒閾值（天）</span>
        <input
          type="number"
          value={thresholdDays}
          min={1}
          max={30}
          onChange={(e) => onThresholdChange(Math.max(1, Number(e.target.value)))}
          aria-label="延誤提醒閾值天數"
        />
      </label>
      <small>預設 3 天；可按合約調整。</small>
    </section>
  )
}
