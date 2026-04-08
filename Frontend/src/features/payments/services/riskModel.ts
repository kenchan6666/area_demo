import type { PaymentMilestone, PaymentRiskLevel } from '../types/payments.types'

export interface RiskEvaluationInput {
  paidRatioBeforePrecompletion: number
  hasOpenDispute: boolean
  hasUnresolvedMajorDefect: boolean
}

export interface RiskEvaluationResult {
  level: PaymentRiskLevel
  reasonCodes: string[]
}

export function evaluatePaymentRisk(input: RiskEvaluationInput): RiskEvaluationResult {
  const reasonCodes: string[] = []

  if (input.hasOpenDispute) {
    reasonCodes.push('open-dispute-hold')
  }

  if (input.hasUnresolvedMajorDefect) {
    reasonCodes.push('major-defect-block')
  }

  if (input.paidRatioBeforePrecompletion >= 0.6) {
    reasonCodes.push('high-precompletion-paid-ratio')
  }

  const isHigh =
    input.hasOpenDispute || input.hasUnresolvedMajorDefect || input.paidRatioBeforePrecompletion >= 0.6

  if (isHigh) {
    return { level: 'high', reasonCodes }
  }

  if (input.paidRatioBeforePrecompletion >= 0.4) {
    return { level: 'medium', reasonCodes: ['high-precompletion-paid-ratio'] }
  }

  return { level: 'low', reasonCodes }
}

export function recalculateMilestoneRisk(
  milestone: PaymentMilestone,
  paidRatioBeforePrecompletion: number,
): PaymentMilestone {
  const next = evaluatePaymentRisk({
    paidRatioBeforePrecompletion,
    hasOpenDispute: milestone.disputeOpen,
    hasUnresolvedMajorDefect: milestone.hasOpenMajorDefect,
  })

  return {
    ...milestone,
    riskLevel: next.level,
    riskReasonCodes: next.reasonCodes,
  }
}
