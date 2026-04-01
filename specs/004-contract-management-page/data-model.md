# Phase 1 Data Model - Contract Management Page (Frontend + Mock Data)

## 1. RenovationCase
- Purpose: Core case context binding contracts, risks, progress reminders, and evidence.
- Fields:
  - caseId (string, required)
  - projectId (string, required)
  - ownerId (string, required)
  - contractorId (string, required)
  - title (string, required)
  - status (enum: drafting, in_progress, disputed, completed, required)
  - createdAt (datetime, required)
  - updatedAt (datetime, required)
- Validation rules:
  - caseId must be unique.
  - status transitions must follow defined lifecycle.
- Relationships:
  - one-to-many with ContractVersion, RiskFinding, ProgressReminder, EvidenceItem.

## 2. ContractVersion
- Purpose: Versioned contract draft and signed record.
- Fields:
  - contractId (string, required)
  - caseId (string, required)
  - versionNo (integer, required)
  - status (enum: draft, ready_to_sign, partially_signed, active, archived, required)
  - effectiveAt (datetime, optional)
  - createdBy (string, required)
  - createdAt (datetime, required)
- Validation rules:
  - only one active version per case.
  - active status requires owner + contractor signatures complete.
- State transitions:
  - draft -> ready_to_sign -> partially_signed -> active
  - active -> archived (when superseded)

## 3. SignatureRecord
- Purpose: Tracks signature actions per party and determines effectiveness.
- Fields:
  - signatureId (string, required)
  - contractId (string, required)
  - partyRole (enum: owner, contractor, advisor, required)
  - signed (boolean, required)
  - signedAt (datetime, optional)
  - signMethod (enum: click_confirm, digital_stamp, required)
- Validation rules:
  - owner and contractor signature records must exist.
  - contract cannot become active without both signed=true.

## 4. ScopeWorkItem
- Purpose: Contract work scope item linked to room and trade.
- Fields:
  - scopeItemId (string, required)
  - contractId (string, required)
  - roomName (string, required)
  - workType (enum: hacking, mep, masonry, painting, carpentry, waterproofing, required)
  - included (boolean, required)
  - note (string, optional)
- Validation rules:
  - roomName + workType must be unique within same contract version.

## 5. PaymentMilestone
- Purpose: Payment schedule and risk gating state.
- Fields:
  - paymentId (string, required)
  - contractId (string, required)
  - label (string, required)
  - percentage (number, required)
  - amountHKD (number, required)
  - dueRule (string, required)
  - cumulativePercentage (number, required)
- Validation rules:
  - cumulativePercentage must not exceed 100.
  - when first or cumulative >60, acknowledgment is required before sign completion.

## 6. PaymentRiskAcknowledgment
- Purpose: Mandatory acknowledgment when payment exceeds policy threshold.
- Fields:
  - ackId (string, required)
  - contractId (string, required)
  - acknowledgedBy (string, required)
  - reason (string, required)
  - acknowledgedAt (datetime, required)
- Validation rules:
  - reason must be non-empty if threshold exceeded.
  - at least one acknowledgment must exist before final activation.

## 7. ClauseRiskFinding
- Purpose: Legal clause analysis result with remediation guidance.
- Fields:
  - findingId (string, required)
  - contractId (string, required)
  - clauseKey (string, required)
  - riskLevel (enum: green, yellow, red, required)
  - issueType (enum: missing, ambiguous, disclaimer, unilateral_termination, warranty_gap, required)
  - explanation (string, required)
  - suggestion (string, required)
- Validation rules:
  - red findings must include explicit suggested action.

## 8. QuoteVarianceFinding
- Purpose: Budget decomposition variance and omission detection result.
- Fields:
  - varianceId (string, required)
  - contractId (string, required)
  - itemName (string, required)
  - varianceType (enum: high, low, missing, required)
  - riskLevel (enum: green, yellow, red, required)
  - referenceRangeMinHKD (number, optional)
  - referenceRangeMaxHKD (number, optional)
- Validation rules:
  - missing items must set varianceType=missing and riskLevel>=yellow.

## 9. ProgressReminder
- Purpose: In-progress legal reminder triggered by delay/payment/quality conditions.
- Fields:
  - reminderId (string, required)
  - caseId (string, required)
  - triggerType (enum: delay, payment_ratio, quality, abandonment, structure, required)
  - thresholdDays (integer, required, default 3)
  - customThresholdDays (integer, optional)
  - severity (enum: yellow, red, required)
  - message (string, required)
  - createdAt (datetime, required)
- Validation rules:
  - effective threshold = customThresholdDays when set, else thresholdDays.

## 10. StructureSafetyAlert
- Purpose: Compliance reminder for structural and regulated works.
- Fields:
  - alertId (string, required)
  - caseId (string, required)
  - structureInvolved (boolean, required)
  - requiresAuthorityApproval (boolean, required)
  - requiresRegisteredContractor (boolean, required)
  - legalNotice (string, required)
- Validation rules:
  - when structureInvolved=true, both requirement flags must be true.

## 11. DisputeCase
- Purpose: Tracks dispute lifecycle and process guidance context.
- Fields:
  - disputeId (string, required)
  - caseId (string, required)
  - stage (enum: negotiation, mediation, arbitration, small_claims, closed, required)
  - openedAt (datetime, required)
  - status (enum: open, in_review, resolved, required)
- Validation rules:
  - dispute stage must be one of supported legal pathways.

## 12. EvidenceItem
- Purpose: Evidence artifact uploaded for dispute/legal handling.
- Fields:
  - evidenceId (string, required)
  - disputeId (string, required)
  - type (enum: contract, quotation, receipt, photo, video, chat_log, notice, required)
  - uploaderId (string, required)
  - visibilityScope (enum: case_related_roles, required)
  - canEdit (boolean, required)
  - canDelete (boolean, required)
  - uploadedAt (datetime, required)
  - retentionUntil (date, required)
- Validation rules:
  - visibilityScope is always case_related_roles.
  - edit/delete allowed only to uploader or case owner.
  - retentionUntil must be >= uploadedAt + 7 years.

## 13. AuditEvent
- Purpose: Immutable trace of critical actions.
- Fields:
  - auditId (string, required)
  - caseId (string, required)
  - actorId (string, required)
  - actionType (enum: create_draft, update_clause, risk_ack, sign_owner, sign_contractor, upload_evidence, delete_evidence, generate_bundle, required)
  - actionDetail (string, required)
  - occurredAt (datetime, required)
  - retentionUntil (date, required)
- Validation rules:
  - events are append-only.
  - retentionUntil must be >= occurredAt + 7 years.
