import { appendAuditEvent } from './auditTrail'
import { executePaymentAttempt, executeRecurringSequence } from './gatewayMockService'
import { addAttempt, getPaymentsState, getWorkspace, setMilestones, setPaymentPlan } from '../state/paymentsStore'
import { paymentErrorCodes } from './errorCodes'
import { recalculateMilestoneRisk } from './riskModel'
import type {
  ExecutePaymentPayload,
  ExecutePaymentResponse,
  ExecuteRecurringResponse,
  PaymentWorkspaceResponse,
} from './contracts'
import type {
  MilestoneReleaseStatus,
  PaymentMilestone,
  ProjectPaymentPlan,
  ReleaseCheckResult,
} from '../types/payments.types'

function computeReleaseCheck(milestone: PaymentMilestone): ReleaseCheckResult {
  const reasons: string[] = []

  if (milestone.acceptanceStatus !== 'accepted') {
    reasons.push(paymentErrorCodes.acceptanceRequiredForRelease)
  }

  if (milestone.hasOpenMajorDefect) {
    reasons.push(paymentErrorCodes.majorDefectsBlockFinalPayment)
  }

  if (milestone.disputeOpen) {
    reasons.push(paymentErrorCodes.disputeHoldActive)
  }

  if (!milestone.homeownerApprovedAt) {
    reasons.push(paymentErrorCodes.homeownerApprovalRequired)
  }

  return {
    acceptanceApproved: milestone.acceptanceStatus === 'accepted',
    majorDefectsOpen: milestone.hasOpenMajorDefect,
    disputeOpen: milestone.disputeOpen,
    homeownerApprovalRequired: !milestone.homeownerApprovedAt,
    overrideEligible: milestone.acceptanceStatus !== 'accepted',
    canProceed: reasons.length === 0,
    reasons,
  }
}

function updateMilestone(milestoneId: string, updater: (item: PaymentMilestone) => PaymentMilestone): PaymentMilestone {
  let updated: PaymentMilestone | null = null
  const milestones = getPaymentsState().milestones.map((item) => {
    if (item.id !== milestoneId) {
      return item
    }
    updated = updater(item)
    return updated
  })
  setMilestones(milestones)

  if (!updated) {
    throw new Error('milestone_not_found')
  }

  return updated
}

export async function getPaymentWorkspace(projectId: string): Promise<PaymentWorkspaceResponse> {
  const workspace = getWorkspace()
  appendAuditEvent(projectId, 'workspace_loaded', 'owner-001', {
    milestoneCount: workspace.milestones.length,
  })

  return {
    paymentPlan: workspace.paymentPlan,
    milestones: workspace.milestones,
    budgetSummary: {
      ...workspace.budgetSummary,
      highRiskPrecompletionPercent: workspace.budgetSummary.riskLevel === 'high',
    },
    reminders: workspace.budgetSummary.riskReasonCodes,
  }
}

export async function upsertPaymentPlan(
  projectId: string,
  payload: Pick<ProjectPaymentPlan, 'scheduleTemplate' | 'totalContractValue' | 'upfrontCapPercent' | 'retentionPercent'>,
) {
  if (payload.upfrontCapPercent > 40) {
    throw new Error(paymentErrorCodes.upfrontCapExceeded)
  }

  if (payload.retentionPercent < 5 || payload.retentionPercent > 10) {
    throw new Error(paymentErrorCodes.milestoneSumInvalid)
  }

  const now = new Date().toISOString()
  const current = getPaymentsState().paymentPlan
  const updated: ProjectPaymentPlan = {
    ...current,
    ...payload,
    updatedAt: now,
  }

  setPaymentPlan(updated)
  appendAuditEvent(projectId, 'payment_plan_upserted', 'owner-001', payload)

  return {
    paymentPlan: updated,
    milestones: getPaymentsState().milestones,
  }
}

export async function requestMilestoneRelease(milestoneId: string, contractorId: string) {
  const milestone = getPaymentsState().milestones.find((item) => item.id === milestoneId)
  if (!milestone) {
    throw new Error('milestone_not_found')
  }

  const releaseCheck = computeReleaseCheck(milestone)
  appendAuditEvent('proj-hk-001', 'release_requested', contractorId, { milestoneId, releaseCheck })

  return {
    milestone,
    releaseCheck,
  }
}

export async function approveMilestoneRelease(milestoneId: string, ownerId: string, note?: string) {
  const milestone = updateMilestone(milestoneId, (item) => ({
    ...item,
    homeownerApprovedAt: new Date().toISOString(),
  }))

  appendAuditEvent('proj-hk-001', 'release_approved', ownerId, { milestoneId, note: note ?? null })

  return {
    milestone,
    approvalEventId: `approval-${milestoneId}`,
  }
}

export async function executePayment(
  milestoneId: string,
  payload: ExecutePaymentPayload,
): Promise<ExecutePaymentResponse> {
  const response = executePaymentAttempt(milestoneId, payload)
  addAttempt(response.paymentAttempt)

  updateMilestone(milestoneId, (item) => {
    const total = getPaymentsState().paymentPlan.totalContractValue
    const paid = getWorkspace().budgetSummary.paidValue + response.paymentAttempt.requestedAmount
    const ratio = total > 0 ? paid / total : 0
    const releaseStatus: MilestoneReleaseStatus =
      response.paymentAttempt.status === 'paid'
        ? 'paid'
        : response.paymentAttempt.status === 'failed'
          ? 'failed'
          : 'pending'

    const withStatus: PaymentMilestone = {
      ...item,
      releaseStatus,
    }
    return recalculateMilestoneRisk(withStatus, ratio)
  })

  appendAuditEvent('proj-hk-001', 'payment_executed', 'owner-001', {
    milestoneId,
    method: payload.method,
    amount: payload.amount,
  })

  return response
}

export async function listPaymentAttempts(
  _projectId: string,
  filters?: {
    status?: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'disputed'
    milestoneId?: string
  },
) {
  let attempts = [...getPaymentsState().attempts]

  if (filters?.status) {
    attempts = attempts.filter((item) => item.status === filters.status)
  }

  if (filters?.milestoneId) {
    attempts = attempts.filter((item) => item.milestoneId === filters.milestoneId)
  }

  return {
    attempts,
  }
}

export async function executeRecurringPayments(
  milestoneId: string,
  payload: {
    method: ExecutePaymentPayload['method']
    totalAmount: number
    installmentCount: number
    scheduleMode: 'immediate' | 'staged'
    idempotencyKey: string
  },
): Promise<ExecuteRecurringResponse> {
  const result = executeRecurringSequence(milestoneId, payload)
  result.attempts.forEach((item) => addAttempt(item))

  appendAuditEvent('proj-hk-001', 'recurring_payment_executed', 'owner-001', {
    milestoneId,
    installmentCount: payload.installmentCount,
    totalAmount: payload.totalAmount,
  })

  return result
}

export async function confirmMilestoneAmount(milestoneId: string, amount: number): Promise<PaymentMilestone> {
  if (amount <= 0) {
    throw new Error(paymentErrorCodes.milestoneSumInvalid)
  }

  const total = getPaymentsState().paymentPlan.totalContractValue
  if (total > 0 && amount / total > 0.4) {
    throw new Error(paymentErrorCodes.upfrontCapExceeded)
  }

  const milestone = updateMilestone(milestoneId, (item) => ({
    ...item,
    amount,
  }))

  appendAuditEvent('proj-hk-001', 'milestone_amount_confirmed', 'owner-001', {
    milestoneId,
    amount,
  })

  return milestone
}
