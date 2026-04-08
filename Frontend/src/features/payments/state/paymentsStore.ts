import { attemptsFixture } from '../mock/attempts.fixture'
import { disputeFixture } from '../mock/dispute.fixture'
import { milestoneFixture } from '../mock/milestone.fixture'
import { paymentPlanFixture } from '../mock/paymentPlan.fixture'
import { evaluatePaymentRisk } from '../services/riskModel'
import type {
  DisputeCase,
  PaymentAttempt,
  PaymentEvidence,
  PaymentMilestone,
  PaymentWorkspace,
  ProjectPaymentPlan,
  RefundRequest,
} from '../types/payments.types'

interface InternalPaymentsState {
  paymentPlan: ProjectPaymentPlan
  milestones: PaymentMilestone[]
  attempts: PaymentAttempt[]
  disputes: DisputeCase[]
  refunds: RefundRequest[]
  evidenceTimeline: PaymentEvidence[]
}

const state: InternalPaymentsState = {
  paymentPlan: { ...paymentPlanFixture },
  milestones: [...milestoneFixture],
  attempts: [...attemptsFixture],
  disputes: [...disputeFixture],
  refunds: [],
  evidenceTimeline: [],
}

function paidAmount(): number {
  return state.attempts
    .filter((item) => item.status === 'paid')
    .reduce((sum, item) => sum + item.requestedAmount, 0)
}

export function getPaymentsState(): InternalPaymentsState {
  return state
}

export function getWorkspace(): PaymentWorkspace {
  const total = state.paymentPlan.totalContractValue
  const paid = paidAmount()
  const ratio = total > 0 ? paid / total : 0
  const hasOpenDispute = state.disputes.some((item) => item.status === 'open' || item.status === 'in_review')
  const hasMajorDefect = state.milestones.some((item) => item.hasOpenMajorDefect)
  const risk = evaluatePaymentRisk({
    paidRatioBeforePrecompletion: ratio,
    hasOpenDispute,
    hasUnresolvedMajorDefect: hasMajorDefect,
  })

  return {
    paymentPlan: state.paymentPlan,
    milestones: state.milestones,
    attempts: state.attempts,
    disputes: state.disputes,
    refunds: state.refunds,
    evidenceTimeline: state.evidenceTimeline,
    budgetSummary: {
      totalValue: total,
      paidValue: paid,
      remainingValue: Math.max(0, total - paid),
      riskLevel: risk.level,
      riskReasonCodes: risk.reasonCodes,
    },
  }
}

export function selectBudgetRiskLevel() {
  return getWorkspace().budgetSummary.riskLevel
}

export function selectBudgetRiskReasonCodes() {
  return getWorkspace().budgetSummary.riskReasonCodes
}

export function setMilestones(next: PaymentMilestone[]): void {
  state.milestones = next
}

export function setPaymentPlan(next: ProjectPaymentPlan): void {
  state.paymentPlan = next
}

export function addAttempt(next: PaymentAttempt): void {
  state.attempts = [...state.attempts, next]
}

export function addDispute(next: DisputeCase): void {
  state.disputes = [...state.disputes, next]
}

export function addRefund(next: RefundRequest): void {
  state.refunds = [...state.refunds, next]
}

export function addEvidence(next: PaymentEvidence): void {
  state.evidenceTimeline = [...state.evidenceTimeline, next]
}

export function resetPaymentsStore(): void {
  state.paymentPlan = { ...paymentPlanFixture }
  state.milestones = [...milestoneFixture]
  state.attempts = [...attemptsFixture]
  state.disputes = [...disputeFixture]
  state.refunds = []
  state.evidenceTimeline = []
}
