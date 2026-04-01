import type { PaymentMilestoneRecord, ScopeItemRecord, SignatureRecord } from '../types'

export type RequiredClauseInput = {
  insuranceText: string
  warrantyMonths: number
  disputePath: string[]
  scopeItems: ScopeItemRecord[]
  paymentMilestones: PaymentMilestoneRecord[]
}

export const REQUIRED_CLAUSE_KEYS = ['scope', 'payment', 'warranty', 'insurance', 'disputePath'] as const

export function validateRequiredClauses(input: RequiredClauseInput) {
  const missing: string[] = []

  if (!input.scopeItems.length) {
    missing.push('scope')
  }
  if (!input.paymentMilestones.length) {
    missing.push('payment')
  }
  if (input.warrantyMonths <= 0) {
    missing.push('warranty')
  }
  if (!input.insuranceText.trim()) {
    missing.push('insurance')
  }
  if (!input.disputePath.length) {
    missing.push('disputePath')
  }

  return {
    isComplete: missing.length === 0,
    missing,
  }
}

export function requiresPaymentRiskAcknowledgment(paymentMilestones: PaymentMilestoneRecord[]) {
  return paymentMilestones.some((item) => item.percentage > 60 || item.cumulativePercentage > 60)
}

export function canActivateContract(signatures: SignatureRecord[], hasRequiredClauses: boolean, hasRiskAcknowledgment: boolean) {
  return hasRequiredClauses && signatures.every((signature) => signature.signed) && hasRiskAcknowledgment
}