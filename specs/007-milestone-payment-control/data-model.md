# Data Model - Milestone Payment Control

## 1. ProjectPaymentPlan
Represents project-level payment structure and policy envelope.

### Fields
- id: string
- projectId: string
- name: string
- currency: string
- totalContractValue: number
- upfrontCapPercent: number (default 40)
- retentionPercent: number (5-10)
- scheduleTemplate: string (e.g., `40-30-20-10`)
- status: draft | active | locked | completed | cancelled
- recurringEligible: boolean
- createdAt: datetime
- updatedAt: datetime

### Validation Rules
- `upfrontCapPercent` must be > 0 and <= 40 by default policy.
- `retentionPercent` must be >= 5 and <= 10.
- Sum of milestone percentages must equal 100.

## 2. PaymentMilestone
Represents a scheduled release stage in the payment plan.

### Fields
- id: string
- paymentPlanId: string
- stageCode: string (e.g., hacking, plumbing, painting)
- stageLabel: string
- sequence: number
- expectedDate: date
- percentOfTotal: number
- amount: number
- acceptanceStatus: not_started | pending_review | accepted | rejected | overridden
- releaseStatus: scheduled | pending | paid | failed | cancelled | refunded | disputed
- requiresHomeownerApproval: boolean
- isRetentionMilestone: boolean
- hasOpenMajorDefect: boolean
- riskLevel: low | medium | high
- riskReasonCodes: string[]

### Validation Rules
- Cannot release when `acceptanceStatus != accepted` unless override approved.
- Final/retention milestones require no open major defects.
- Amount must match percentage within currency precision rules.
- Risk level must be derived from deterministic policy (paid ratio + dispute/major-defect blockers).

## 3. PaymentAttempt
Captures every payment execution attempt (successful or not).

### Fields
- id: string
- milestoneId: string
- method: card | fps_qr | ewallet | bank_transfer
- requestedAmount: number
- status: pending | paid | failed | cancelled | refunded | partial
- idempotencyKey: string
- recurringGroupId: string | null
- installmentIndex: number | null
- installmentCount: number | null
- initiatedByUserId: string
- initiatedByRole: homeowner | contractor | admin
- initiatedAt: datetime
- completedAt: datetime | null
- failureCode: string | null
- failureMessage: string | null

### Validation Rules
- Every submission must generate a `PaymentAttempt`.
- Duplicate `idempotencyKey` within replay window returns existing attempt state.
- If recurring execution is used, `installmentIndex` and `installmentCount` are required and must satisfy `1 <= installmentIndex <= installmentCount`.

## 4. PaymentGatewayTransaction
Represents gateway-facing transaction details.

### Fields
- id: string
- paymentAttemptId: string
- provider: mock_gateway | stripe_like | local_pg
- externalTransactionId: string
- providerStatus: initiated | authorized | settled | failed | reversed | refunded
- providerResponseCode: string | null
- providerResponseMessage: string | null
- processedAt: datetime

### Validation Rules
- Must exist for all non-bank-transfer attempts.
- Refund transactions must link back to original payment attempt.

## 5. PaymentEvidence
Stores structured proof and metadata for payment actions.

### Fields
- id: string
- milestoneId: string
- paymentAttemptId: string | null
- evidenceType: transfer_receipt | screenshot | note | system_audit
- fileRef: string | null
- transactionRef: string | null
- acceptanceSnapshot: string
- actorUserId: string
- actorRole: homeowner | contractor | admin
- actorIp: string
- note: string | null
- createdAt: datetime
- retentionUntil: date

### Validation Rules
- Bank transfer requires at least one receipt evidence item.
- Evidence entries are append-only after creation.
- `retentionUntil` must be at least 7 years after transaction completion or linked dispute closure.

## 6. RefundRequest
Represents a full or partial refund workflow item.

### Fields
- id: string
- milestoneId: string
- paymentAttemptId: string
- requestedByUserId: string
- refundType: full | partial
- requestedAmount: number
- reason: string
- status: open | under_review | approved | rejected | processed
- decisionByUserId: string | null
- decisionNote: string | null
- createdAt: datetime
- resolvedAt: datetime | null
- retentionUntil: date

### Validation Rules
- `requestedAmount` must be > 0 and <= paid amount.
- Processed refunds must have linked gateway reversal/refund record.
- `retentionUntil` must be at least 7 years after `resolvedAt` when resolved.

## 7. DisputeCase
Represents payment dispute lifecycle and mediation state.

### Fields
- id: string
- milestoneId: string
- openedByUserId: string
- reasonCategory: defective_work | incomplete_work | overcharge | unauthorized_release | other
- summary: string
- status: open | in_review | escalated | resolved | closed
- escalationDueAt: datetime
- escalatedAt: datetime | null
- resolutionType: refund_full | refund_partial | release_confirmed | cancelled | other | null
- resolutionNote: string | null
- createdAt: datetime
- resolvedAt: datetime | null
- retentionUntil: date

### Validation Rules
- While status is `open`, `in_review`, or `escalated`, linked milestone cannot release.
- Auto-escalate when unresolved for >= 14 days.
- `retentionUntil` must be at least 7 years after `resolvedAt` when case is resolved.

## Relationships
- `ProjectPaymentPlan` 1:N `PaymentMilestone`
- `PaymentMilestone` 1:N `PaymentAttempt`
- `PaymentAttempt` 1:1..N `PaymentGatewayTransaction`
- `PaymentMilestone` 1:N `PaymentEvidence`
- `PaymentAttempt` 1:N `PaymentEvidence`
- `PaymentMilestone` 1:N `RefundRequest`
- `PaymentMilestone` 1:N `DisputeCase`

## State Transitions

### Milestone releaseStatus
- scheduled -> pending (release requested and eligibility checks pass)
- pending -> paid (gateway success)
- pending -> failed (gateway failure)
- pending -> cancelled (manual cancellation)
- paid -> refunded (full/partial refund processed)
- paid/pending -> disputed (dispute opened)
- disputed -> paid (dispute resolved as release confirmed)
- disputed -> refunded (dispute resolved with refund)

### DisputeCase status
- open -> in_review
- in_review -> escalated (14-day SLA breach)
- in_review/escalated -> resolved
- resolved -> closed
