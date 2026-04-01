import type { ContractRiskLevel } from '../types'

export function aggregateRiskLevel(findings: Array<{ riskLevel: ContractRiskLevel }>): ContractRiskLevel {
  if (findings.some((f) => f.riskLevel === 'red')) return 'red'
  if (findings.some((f) => f.riskLevel === 'yellow')) return 'yellow'
  return 'green'
}

export function countByRiskLevel(findings: Array<{ riskLevel: ContractRiskLevel }>) {
  return {
    red: findings.filter((f) => f.riskLevel === 'red').length,
    yellow: findings.filter((f) => f.riskLevel === 'yellow').length,
    green: findings.filter((f) => f.riskLevel === 'green').length,
  }
}

export const RISK_COLORS: Record<ContractRiskLevel, string> = {
  red: '#d93025',
  yellow: '#f29900',
  green: '#1e8e3e',
}

export function riskColor(level: ContractRiskLevel): string {
  return RISK_COLORS[level]
}

export function riskLabel(level: ContractRiskLevel): string {
  return { red: '高風險', yellow: '中風險', green: '低風險' }[level]
}
