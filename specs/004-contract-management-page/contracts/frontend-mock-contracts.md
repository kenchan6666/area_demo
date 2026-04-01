# Contract Interface Specification - Contract Management (Frontend Mock)

## Scope
Defines frontend-consumed mock interfaces for contract management flows. These contracts are designed to be backend-replaceable without changing page-level UI behavior.

## 1. Load Case Contract Workspace
- Interface: `getContractWorkspace(caseId)`
- Input:
  - caseId: string
- Output:
  - case: RenovationCase
  - activeContract: ContractVersion
  - signatures: SignatureRecord[]
  - scopeItems: ScopeWorkItem[]
  - paymentMilestones: PaymentMilestone[]
  - clauseFindings: ClauseRiskFinding[]
  - quoteFindings: QuoteVarianceFinding[]
  - reminders: ProgressReminder[]
  - structureAlert: StructureSafetyAlert | null

## 2. Save Contract Draft
- Interface: `saveContractDraft(contractId, payload)`
- Input payload:
  - scopeItems: ScopeWorkItem[]
  - paymentMilestones: PaymentMilestone[]
  - clauseEdits: Record<string, string>
  - materialSpecs: Record<string, string>
  - warrantyMonths: number
  - insuranceText: string
  - disputePath: string[]
- Output:
  - contract: ContractVersion (status=draft or ready_to_sign)
  - validationErrors: string[]

## 3. Run Contract Risk Scan
- Interface: `scanContractRisks(contractId)`
- Input:
  - contractId: string
- Output:
  - clauseFindings: ClauseRiskFinding[]
  - quoteFindings: QuoteVarianceFinding[]
  - summary:
    - greenCount: number
    - yellowCount: number
    - redCount: number

## 4. Submit Payment Risk Acknowledgment
- Interface: `acknowledgePaymentRisk(contractId, reason)`
- Input:
  - contractId: string
  - reason: string (required when payment ratio > 60%)
- Output:
  - acknowledgment: PaymentRiskAcknowledgment
  - signEligibility: boolean

## 5. Sign Contract
- Interface: `signContract(contractId, partyRole)`
- Input:
  - contractId: string
  - partyRole: owner | contractor
- Output:
  - signatures: SignatureRecord[]
  - contractStatus: draft | ready_to_sign | partially_signed | active
  - effectiveAt: datetime | null
- Behavior contract:
  - Contract becomes active only when both owner and contractor are signed.

## 6. Load In-Progress Legal Reminders
- Interface: `getProgressLegalReminders(caseId)`
- Input:
  - caseId: string
- Output:
  - reminders: ProgressReminder[]
  - appliedDelayThresholdDays: number
- Behavior contract:
  - Default threshold is 3 days, overridden by contract-specific threshold when configured.

## 7. Evidence Management

### 7.1 Upload evidence
- Interface: `uploadEvidence(disputeId, fileMeta)`
- Output:
  - evidence: EvidenceItem

### 7.2 Delete evidence
- Interface: `deleteEvidence(evidenceId, actorId)`
- Output:
  - success: boolean
  - errorCode: null | forbidden
- Behavior contract:
  - Only uploader and owner can delete.

### 7.3 List evidence
- Interface: `listEvidence(disputeId, actorId)`
- Output:
  - evidenceItems: EvidenceItem[]
- Behavior contract:
  - Only case-related roles can view.

## 8. Generate Evidence Package Summary
- Interface: `generateEvidenceBundle(disputeId)`
- Output:
  - bundleId: string
  - generatedAt: datetime
  - summary:
    - caseTitle: string
    - disputeStage: string
    - evidenceCountByType: Record<string, number>
    - timelineEntries: Array<{date: string; event: string}>
  - exportStatus: ready

## 9. Error Contract
- Standard error shape:
  - code: string
  - message: string
  - userHint: string
- Required codes:
  - `missing_required_clause`
  - `payment_ack_required`
  - `signature_incomplete`
  - `permission_denied`
  - `retention_policy_violation`
