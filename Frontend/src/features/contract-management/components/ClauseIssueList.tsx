import type { ClauseFindingRecord } from '../types'
import { riskColor, riskLabel } from '../services/riskMapping'

type ClauseIssueListProps = {
  findings: ClauseFindingRecord[]
}

export function ClauseIssueList({ findings }: ClauseIssueListProps) {
  if (!findings.length) {
    return <p>未發現合約條款問題。</p>
  }

  return (
    <ul>
      {findings.map((finding) => (
        <li key={finding.findingId}>
          <strong style={{ color: riskColor(finding.riskLevel) }}>[{riskLabel(finding.riskLevel)}]</strong>{' '}
          {finding.clauseKey}: {finding.explanation}
          <br />
          <em>建議：{finding.suggestion}</em>
        </li>
      ))}
    </ul>
  )
}
