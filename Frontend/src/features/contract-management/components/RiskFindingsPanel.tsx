import { useMemo } from 'react'

import type { ClauseFindingRecord, QuoteFindingRecord } from '../types'
import { aggregateRiskLevel, countByRiskLevel } from '../services/riskMapping'
import { ClauseIssueList } from './ClauseIssueList'
import { QuoteVarianceList } from './QuoteVarianceList'
import { RiskSummaryBar } from './RiskSummaryBar'

type RiskFindingsPanelProps = {
  clauseFindings: ClauseFindingRecord[]
  quoteFindings: QuoteFindingRecord[]
  scanning: boolean
  scanError: string | null
  onScan: () => void
}

export function RiskFindingsPanel({
  clauseFindings,
  quoteFindings,
  scanning,
  scanError,
  onScan,
}: RiskFindingsPanelProps) {
  const allFindings = useMemo(() => [...clauseFindings, ...quoteFindings], [clauseFindings, quoteFindings])
  const counts = useMemo(() => countByRiskLevel(allFindings), [allFindings])
  const overallRisk = useMemo(() => aggregateRiskLevel(allFindings), [allFindings])

  return (
    <section className="cm-card" data-testid="risk-findings-panel" aria-label="風險掃描結果區">
      <h3>風險掃描結果（整體：{overallRisk}）</h3>
      <div className="cm-actions">
        <button type="button" onClick={onScan} disabled={scanning}>
          {scanning ? '掃描中…' : '重新掃描'}
        </button>
      </div>
      {scanError ? <p className="cm-error" role="alert">{scanError}</p> : null}
      <RiskSummaryBar counts={counts} />
      <h4>條款風險</h4>
      <ClauseIssueList findings={clauseFindings} />
      <h4>報價差異</h4>
      <QuoteVarianceList findings={quoteFindings} />
    </section>
  )
}
