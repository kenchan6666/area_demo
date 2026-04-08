export type PaymentMethod = 'card' | 'fps_qr' | 'ewallet' | 'bank_transfer'
export type PaymentRiskLevel = 'low' | 'medium' | 'high'

export type AcceptanceStatus =
  | 'not_started'
  | 'pending_review'
  | 'accepted'
  | 'rejected'
  | 'overridden'

export type MilestoneReleaseStatus =
  | 'scheduled'
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded'
  | 'disputed'

export type PaymentAttemptStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'partial'

export type GatewayProviderStatus =
  | 'initiated'
  | 'authorized'
  | 'settled'
  | 'failed'
  | 'reversed'
  | 'refunded'

export type ActorRole = 'homeowner' | 'contractor' | 'admin'

export interface ProjectPaymentPlan {
  id: string
  projectId: string
  name: string
  currency: string
  totalContractValue: number
  upfrontCapPercent: number
  retentionPercent: number
  scheduleTemplate: string
  status: 'draft' | 'active' | 'locked' | 'completed' | 'cancelled'
  recurringEligible: boolean
  createdAt: string
  updatedAt: string
}

export interface PaymentMilestone {
  id: string
  paymentPlanId: string
  stageCode: string
  stageLabel: string
  sequence: number
  expectedDate: string
  percentOfTotal: number
  amount: number
  acceptanceStatus: AcceptanceStatus
  releaseStatus: MilestoneReleaseStatus
  requiresHomeownerApproval: boolean
  isRetentionMilestone: boolean
  hasOpenMajorDefect: boolean
  riskLevel: PaymentRiskLevel
  riskReasonCodes: string[]
  disputeOpen: boolean
  homeownerApprovedAt?: string
}

export interface PaymentAttempt {
  id: string
  milestoneId: string
  method: PaymentMethod
  requestedAmount: number
  status: PaymentAttemptStatus
  idempotencyKey: string
  recurringGroupId: string | null
  installmentIndex: number | null
  installmentCount: number | null
  initiatedByUserId: string
  initiatedByRole: ActorRole
  initiatedAt: string
  completedAt: string | null
  failureCode: string | null
  failureMessage: string | null
}

export interface PaymentGatewayTransaction {
  id: string
  paymentAttemptId: string
  provider: 'mock_gateway' | 'stripe_like' | 'local_pg'
  externalTransactionId: string
  providerStatus: GatewayProviderStatus
  providerResponseCode: string | null
  providerResponseMessage: string | null
  processedAt: string
}

export interface PaymentEvidence {
  id: string
  milestoneId: string
  paymentAttemptId: string | null
  evidenceType: 'transfer_receipt' | 'screenshot' | 'note' | 'system_audit'
  fileRef: string | null
  transactionRef: string | null
  acceptanceSnapshot: string
  actorUserId: string
  actorRole: ActorRole
  actorIp: string
  note: string | null
  createdAt: string
  retentionUntil: string
}

export interface RefundRequest {
  id: string
  milestoneId: string
  paymentAttemptId: string
  requestedByUserId: string
  refundType: 'full' | 'partial'
  requestedAmount: number
  reason: string
  status: 'open' | 'under_review' | 'approved' | 'rejected' | 'processed'
  decisionByUserId: string | null
  decisionNote: string | null
  createdAt: string
  resolvedAt: string | null
  retentionUntil: string
}

export interface DisputeCase {
  id: string
  milestoneId: string
  openedByUserId: string
  reasonCategory: 'defective_work' | 'incomplete_work' | 'overcharge' | 'unauthorized_release' | 'other'
  summary: string
  status: 'open' | 'in_review' | 'escalated' | 'resolved' | 'closed'
  escalationDueAt: string
  escalatedAt: string | null
  resolutionType: 'refund_full' | 'refund_partial' | 'release_confirmed' | 'cancelled' | 'other' | null
  resolutionNote: string | null
  createdAt: string
  resolvedAt: string | null
  retentionUntil: string
}

export interface ReleaseCheckResult {
  acceptanceApproved: boolean
  majorDefectsOpen: boolean
  disputeOpen: boolean
  homeownerApprovalRequired: boolean
  overrideEligible: boolean
  canProceed: boolean
  reasons: string[]
}

export interface PaymentWorkspace {
  paymentPlan: ProjectPaymentPlan
  milestones: PaymentMilestone[]
  attempts: PaymentAttempt[]
  disputes: DisputeCase[]
  refunds: RefundRequest[]
  evidenceTimeline: PaymentEvidence[]
  budgetSummary: {
    totalValue: number
    paidValue: number
    remainingValue: number
    riskLevel: PaymentRiskLevel
    riskReasonCodes: string[]
  }
}
