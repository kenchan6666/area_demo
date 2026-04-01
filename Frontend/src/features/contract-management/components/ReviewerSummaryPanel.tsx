import type { ClauseFindingRecord, QuoteFindingRecord, EvidenceItemRecord } from '../types'
import { aggregateRiskLevel, countByRiskLevel, riskColor, riskLabel } from '../services/riskMapping'
import { RiskSummaryBar } from './RiskSummaryBar'

type ReviewerSummaryPanelProps = {
  clauseFindings: ClauseFindingRecord[]
  quoteFindings: QuoteFindingRecord[]
  evidenceItems: EvidenceItemRecord[]
}

export function ReviewerSummaryPanel({ clauseFindings, quoteFindings, evidenceItems }: ReviewerSummaryPanelProps) {
  const allFindings = [...clauseFindings, ...quoteFindings]
  const counts = countByRiskLevel(allFindings)
  const overallRisk = aggregateRiskLevel(allFindings)
  const highRiskClauses = clauseFindings.filter((f) => f.riskLevel === 'red')

  return (
    <section className="cm-card" data-testid="reviewer-summary-panel" aria-label="顧問審閱摘要區">
      <h3>顧問審閱摘要</h3>

      <p>
        整體風險：
        <strong style={{ color: riskColor(overallRisk) }}>{riskLabel(overallRisk)}</strong>
      </p>

      <RiskSummaryBar counts={counts} />

      {highRiskClauses.length ? (
        <div>
          <h4>高風險條款</h4>
          <ul className="cm-list">
            {highRiskClauses.map((finding) => (
              <li key={finding.findingId}>
                {finding.clauseKey}: {finding.explanation}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p>證據索引：{evidenceItems.length} 項（合資格審閱）</p>
    </section>
  )
}
