import type { PaymentMilestoneRecord, ScopeItemRecord } from '../types'
import { MaterialSpecSection } from './MaterialSpecSection'

type ContractDraftFormProps = {
  scopeItems: ScopeItemRecord[]
  paymentMilestones: PaymentMilestoneRecord[]
  insuranceText: string
  warrantyMonths: number
  disputePathText: string
  materialSpecs: Record<string, string>
  missingClauses: string[]
  onInsuranceChange: (value: string) => void
  onWarrantyChange: (value: number) => void
  onDisputePathChange: (value: string) => void
  onMaterialSpecsChange: (value: Record<string, string>) => void
  onSave: () => void
}

export function ContractDraftForm({
  scopeItems,
  paymentMilestones,
  insuranceText,
  warrantyMonths,
  disputePathText,
  materialSpecs,
  missingClauses,
  onInsuranceChange,
  onWarrantyChange,
  onDisputePathChange,
  onMaterialSpecsChange,
  onSave,
}: ContractDraftFormProps) {
  return (
    <section>
      <h3>合約草稿</h3>
      {missingClauses.length ? <p>缺少關鍵條款：{missingClauses.join(', ')}</p> : <p>關鍵條款已齊備，可進入簽署流程。</p>}

      <section>
        <h4>工程範圍</h4>
        <ul>
          {scopeItems.map((item) => (
            <li key={item.scopeItemId}>
              {item.roomName} / {item.workType} / {item.included ? '已包含' : '未包含'}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h4>付款節點</h4>
        <ul>
          {paymentMilestones.map((item) => (
            <li key={item.paymentId}>
              {item.label}: {item.percentage}% / 累計 {item.cumulativePercentage}%
            </li>
          ))}
        </ul>
      </section>

      <label>
        <span>保修（月）</span>
        <input type="number" value={warrantyMonths} min={0} onChange={(event) => onWarrantyChange(Number(event.target.value))} />
      </label>

      <label>
        <span>保險條款</span>
        <textarea value={insuranceText} onChange={(event) => onInsuranceChange(event.target.value)} />
      </label>

      <label>
        <span>爭議處理路徑（逗號分隔）</span>
        <input value={disputePathText} onChange={(event) => onDisputePathChange(event.target.value)} />
      </label>

      <MaterialSpecSection materialSpecs={materialSpecs} onChange={onMaterialSpecsChange} />

      <button type="button" onClick={onSave}>
        保存草稿
      </button>
    </section>
  )
}