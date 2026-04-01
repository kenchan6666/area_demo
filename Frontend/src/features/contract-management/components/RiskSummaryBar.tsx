import type { ContractRiskLevel } from '../types'
import { riskColor, riskLabel } from '../services/riskMapping'

type RiskSummaryBarProps = {
  counts: Record<ContractRiskLevel, number>
}

export function RiskSummaryBar({ counts }: RiskSummaryBarProps) {
  const levels: ContractRiskLevel[] = ['red', 'yellow', 'green']
  return (
    <div className="status-row" data-testid="risk-summary-bar">
      {levels.map((level) => (
        <span key={level} style={{ color: riskColor(level) }}>
          {riskLabel(level)}: {counts[level]}
        </span>
      ))}
    </div>
  )
}
