export type RiskVisualState = 'safe' | 'warning' | 'critical'

export type RiskSemanticToken = {
  colorHex: string
  iconName: string
  animation: 'none' | 'pulse' | 'subtle-glow'
}

const riskSemanticMap: Record<RiskVisualState, RiskSemanticToken> = {
  safe: {
    colorHex: '#1a7f37',
    iconName: 'check-circle',
    animation: 'none',
  },
  warning: {
    colorHex: '#f29900',
    iconName: 'warning',
    animation: 'subtle-glow',
  },
  critical: {
    colorHex: '#d93025',
    iconName: 'alert',
    animation: 'pulse',
  },
}

export function getRiskSemanticToken(state: RiskVisualState) {
  return riskSemanticMap[state]
}

export function getRiskAnimationDurationMs() {
  return 300
}
