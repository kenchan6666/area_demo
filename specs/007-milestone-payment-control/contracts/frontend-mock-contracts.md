# Contract Interface Specification - Milestone Payment Control (Frontend Mock)

## Scope
Defines frontend-consumed mock interfaces for payment planning, gated release, payment execution, disputes/refunds, and evidence export. Contracts are backend-replaceable.

## 1. Load Payment Workspace
- Interface: `getPaymentWorkspace(projectId)`
- Input:
  - projectId: string
- Output:
  - paymentPlan: ProjectPaymentPlan
  - milestones: PaymentMilestone[]
  - budgetSummary:
    - totalValue: number
    - paidValue: number
    - remainingValue: number
    - riskLevel: low | medium | high
    - riskReasonCodes: string[]
    - highRiskPrecompletionPercent: boolean
  - reminders: string[]

## 2. Configure Milestone Plan
- Interface: `upsertPaymentPlan(projectId, payload)`
- Input payload:
  - scheduleTemplate: string
  - totalContractValue: number
  - upfrontCapPercent: number
  - retentionPercent: number
  - milestones: Array<{stageCode: string; expectedDate: date; percentOfTotal: number; amount: number}>
- Output:
  - paymentPlan: ProjectPaymentPlan
  - milestones: PaymentMilestone[]
- Behavior contract:
  - Rejects with `upfront_cap_exceeded` when first milestone exceeds cap.
  - Rejects with `milestone_sum_invalid` when total percentage is not exactly 100.

## 3. Request Milestone Release
- Interface: `requestMilestoneRelease(milestoneId, contractorId)`
- Output:
  - milestone: PaymentMilestone
  - releaseCheck:
    - acceptanceApproved: boolean
    - majorDefectsOpen: boolean
    - disputeOpen: boolean
    - homeownerApprovalRequired: boolean
    - overrideEligible: boolean
    - canProceed: boolean
    - reasons: string[]

## 4. Homeowner Approve Release
- Interface: `approveMilestoneRelease(milestoneId, ownerId, note?)`
- Output:
  - milestone: PaymentMilestone
  - approvalEventId: string
- Behavior contract:
  - Approval is mandatory for all milestones.

## 5. Request Admin Override
- Interface: `requestReleaseOverride(milestoneId, requestorId, reason)`
- Output:
  - overrideRequestId: string
  - status: pending_dual_confirmation

## 6. Confirm Admin Override
- Interface: `confirmReleaseOverride(overrideRequestId, adminId)`
- Output:
  - status: pending_dual_confirmation | approved
  - confirmations: Array<{adminId: string; confirmedAt: datetime}>
- Behavior contract:
  - Requires two distinct admin confirmations.

## 7. Execute Payment Attempt
- Interface: `executePayment(milestoneId, payload)`
- Input payload:
  - method: card | fps_qr | ewallet | bank_transfer
  - amount: number
  - idempotencyKey: string
  - bankTransferProof?: Array<{fileName: string; fileRef: string}>
- Output:
  - paymentAttempt: PaymentAttempt
  - gatewayTransaction: PaymentGatewayTransaction | null
  - nextActions: string[]
- Behavior contract:
  - Bank transfer requires proof (`bank_transfer_proof_required`).
  - Duplicate idempotency key in 10-minute window returns existing result (`idempotent_replay`).

## 7A. Execute Recurring/Installment Payment Sequence
- Interface: `executeRecurringPayments(milestoneId, payload)`
- Input payload:
  - method: card | fps_qr | ewallet | bank_transfer
  - totalAmount: number
  - installmentCount: number
  - scheduleMode: immediate | staged
  - idempotencyKey: string
- Output:
  - attempts: PaymentAttempt[]
  - recurringGroupId: string
  - sequenceStatus: pending | partial | completed | failed
- Behavior contract:
  - Returns per-installment attempt outcomes.
  - Applies idempotency replay on sequence key.

## 8. List Payment Attempts
- Interface: `listPaymentAttempts(projectId, filters?)`
- Input filters:
  - status?: pending | paid | failed | cancelled | refunded | disputed
  - milestoneId?: string
  - fromDate?: date
  - toDate?: date
- Output:
  - attempts: PaymentAttempt[]

## 9. Open Dispute
- Interface: `openDispute(milestoneId, payload)`
- Input payload:
  - reasonCategory: defective_work | incomplete_work | overcharge | unauthorized_release | other
  - summary: string
  - evidence: Array<{evidenceType: string; fileRef?: string; note?: string}>
- Output:
  - disputeCase: DisputeCase
  - milestone: PaymentMilestone (releaseStatus=disputed)

## 10. Respond to Dispute
- Interface: `respondDispute(disputeCaseId, actorId, payload)`
- Input payload:
  - responseNote: string
  - evidence: Array<{evidenceType: string; fileRef?: string; note?: string}>
- Output:
  - disputeCase: DisputeCase
  - timelineEventId: string

## 11. Resolve Dispute
- Interface: `resolveDispute(disputeCaseId, payload)`
- Input payload:
  - resolutionType: refund_full | refund_partial | release_confirmed | cancelled | other
  - resolutionNote: string
- Output:
  - disputeCase: DisputeCase
  - milestone: PaymentMilestone

## 12. Create Refund Request
- Interface: `createRefundRequest(milestoneId, payload)`
- Input payload:
  - refundType: full | partial
  - requestedAmount: number
  - reason: string
  - evidence: Array<{evidenceType: string; fileRef?: string; note?: string}>
- Output:
  - refundRequest: RefundRequest

## 13. Decide Refund Request
- Interface: `decideRefundRequest(refundRequestId, payload)`
- Input payload:
  - decision: approved | rejected
  - decisionNote: string
- Output:
  - refundRequest: RefundRequest

## 14. Process Refund
- Interface: `processRefund(refundRequestId, actorId)`
- Output:
  - refundRequest: RefundRequest
  - paymentAttempt: PaymentAttempt
  - gatewayTransaction: PaymentGatewayTransaction | null

## 15. Get Payment Evidence Timeline
- Interface: `getPaymentEvidenceTimeline(projectId)`
- Output:
  - timeline: PaymentEvidence[]
  - retentionPolicy:
    - retentionYears: 7
    - retentionComputedFrom: transaction_completed_or_dispute_closed

## 16. Export Evidence Pack
- Interface: `exportPaymentEvidencePack(projectId, format)`
- Input:
  - format: csv | pdf | project_archive
- Output:
  - exportRef: string
  - status: ready | failed
  - generatedAt: datetime

## 17. Error Contract
- Standard error shape:
  - code: string
  - message: string
  - userHint: string
- Required codes:
  - `upfront_cap_exceeded`
  - `milestone_sum_invalid`
  - `acceptance_required_for_release`
  - `major_defects_block_final_payment`
  - `dispute_hold_active`
  - `homeowner_approval_required`
  - `override_dual_confirmation_required`
  - `bank_transfer_proof_required`
  - `idempotent_replay`
  - `immutable_audit_violation`
  - `refund_amount_exceeds_paid`
  - `recurring_installment_invalid`
  - `risk_reason_codes_missing`
