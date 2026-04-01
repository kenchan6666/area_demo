import type { QuoteFindingRecord } from '../types'
import { riskColor, riskLabel } from '../services/riskMapping'

type QuoteVarianceListProps = {
  findings: QuoteFindingRecord[]
}

const VARIANCE_TYPE_LABEL: Record<QuoteFindingRecord['varianceType'], string> = {
  high: '報價偏高',
  low: '報價偏低',
  missing: '工程項目缺漏',
}

export function QuoteVarianceList({ findings }: QuoteVarianceListProps) {
  if (!findings.length) {
    return <p>未發現報價差異問題。</p>
  }

  return (
    <ul>
      {findings.map((finding) => (
        <li key={finding.varianceId}>
          <strong style={{ color: riskColor(finding.riskLevel) }}>[{riskLabel(finding.riskLevel)}]</strong>{' '}
          {finding.itemName}: {VARIANCE_TYPE_LABEL[finding.varianceType]}
          {finding.referenceRangeMinHKD !== undefined && finding.referenceRangeMaxHKD !== undefined ? (
            <span>
              {' '}（市場參考區間 HKD {finding.referenceRangeMinHKD.toLocaleString()}–
              {finding.referenceRangeMaxHKD.toLocaleString()}）
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
