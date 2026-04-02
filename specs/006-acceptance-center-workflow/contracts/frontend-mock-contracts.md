# Contract Interface Specification - Acceptance Center (Frontend Mock)

## Scope
Defines frontend-consumed mock interfaces for Acceptance Center workflows. Interfaces are designed to be backend-replaceable without changing page-level behavior.

## 1. Load Acceptance Dashboard
- Interface: `getAcceptanceDashboard(projectId)`
- Input:
  - projectId: string
- Output:
  - acceptanceCase: AcceptanceCase
  - readinessSummary:
    - checklistCompletionPercent: number
    - openDefectCount: number
    - unresolvedMajorDefectCount: number
    - acceptanceReadiness: boolean
  - paymentStatus:
    - finalPaymentBlocked: boolean
    - retentionReleaseState: blocked | partial_released | fully_released
  - warrantyCountdown:
    - daysToExpiry: number | null

## 2. Load Inspection Workspace
- Interface: `getInspectionWorkspace(acceptanceCaseId)`
- Input:
  - acceptanceCaseId: string
- Output:
  - checklist: InspectionChecklist
  - checklistItems: ChecklistItem[]
  - defects: DefectItem[]
  - summary:
    - passCount: number
    - minorDefectCount: number
    - majorDefectCount: number
    - notApplicableCount: number

## 3. Update Checklist Item Outcome
- Interface: `updateChecklistItemOutcome(checklistItemId, outcome, note?)`
- Input:
  - checklistItemId: string
  - outcome: pass | minor_defect | major_defect | not_applicable
  - note: string (optional)
- Output:
  - checklistItem: ChecklistItem
  - checklistSummary:
    - completionPercent: number
    - majorDefectCount: number

## 4. Create Defect Item
- Interface: `createDefect(acceptanceCaseId, payload)`
- Input payload:
  - room: string
  - category: string
  - description: string
  - severity: minor | major
  - repairDeadline: date
  - assigneeId: string
  - media: Array<{mediaType: photo | video; uri: string; capturedAt: datetime}>
- Output:
  - defect: DefectItem
  - media: DefectMedia[]
- Behavior contract:
  - Creation fails with `media_required` if media array is empty.

## 5. Update Defect Status
- Interface: `updateDefectStatus(defectId, status, contractorResponse?)`
- Input:
  - defectId: string
  - status: open | in_repair | pending_recheck | closed
  - contractorResponse: string (optional)
- Output:
  - defect: DefectItem
  - historyEvent: AcceptanceEvent

## 6. Record Defect Waiver
- Interface: `waiveMajorDefect(defectId, reason, approverId)`
- Input:
  - defectId: string
  - reason: string
  - approverId: string
- Output:
  - waiver: DefectWaiver
  - defect: DefectItem
- Behavior contract:
  - Only major defects are waiver-eligible.

## 7. Request Acceptance
- Interface: `requestAcceptance(acceptanceCaseId, contractorId)`
- Input:
  - acceptanceCaseId: string
  - contractorId: string
- Output:
  - acceptanceCase: AcceptanceCase (status=inspection_in_progress or reinspection_required)

## 8. Record Acceptance Decision
- Interface: `recordAcceptanceDecision(acceptanceCaseId, decision, comment?)`
- Input:
  - acceptanceCaseId: string
  - decision: accepted | accepted_with_defects | rejected
  - comment: string (optional)
- Output:
  - acceptanceCase: AcceptanceCase
  - blockingIssues: string[]
- Behavior contract:
  - Decision `accepted` is blocked when unresolved major defects exist without waiver.

## 9. Add Co-signature
- Interface: `addAcceptanceSignature(acceptanceCaseId, signerRole, signerId, decisionAlignment)`
- Input:
  - signerRole: owner | contractor | inspector | legal_reviewer | admin_finance
  - signerId: string
  - decisionAlignment: accepted | accepted_with_defects | rejected | override_approval
- Output:
  - signatures: AcceptanceSignature[]

## 10. Evaluate Final Payment Release
- Interface: `evaluatePaymentRelease(acceptanceCaseId)`
- Output:
  - canReleaseFinalPayment: boolean
  - retentionReleaseState: blocked | partial_released | fully_released
  - reasons: string[]

## 11. Request Manual Override
- Interface: `requestManualReleaseOverride(acceptanceCaseId, requestorId, reason)`
- Output:
  - overrideRequestId: string
  - state: pending_approvals

## 12. Approve Manual Override
- Interface: `approveManualReleaseOverride(overrideRequestId, approverRole, approverId)`
- Input:
  - approverRole: owner | admin_finance
  - approverId: string
- Output:
  - approvalState: pending_approvals | approved
  - approvals:
    - ownerApprovedAt: datetime | null
    - adminFinanceApprovedAt: datetime | null
- Behavior contract:
  - Release eligibility changes only when both owner and admin_finance approvals exist and are from distinct users.

## 13. Generate Closeout Package
- Interface: `generateCloseoutPackage(acceptanceCaseId)`
- Output:
  - closeoutPackage: CloseoutPackage
  - includeSummary:
    - checklistIncluded: boolean
    - defectsIncluded: boolean
    - mediaIncluded: boolean
    - timestampsIncluded: boolean
    - signaturesIncluded: boolean

## 14. Export Closeout Package
- Interface: `exportCloseoutPackage(closeoutPackageId, format)`
- Input:
  - format: pdf | project_archive
- Output:
  - exportRef: string
  - status: ready | failed

## 15. Save Warranty Handover
- Interface: `saveWarrantyHandover(acceptanceCaseId, payload)`
- Input payload:
  - warrantyStartDate: date
  - warrantyEndDate: date
  - coverageItems: string[]
  - claimContactName: string
  - claimContactPhone?: string
  - claimContactEmail?: string
  - reminderLeadDays: number[]
- Output:
  - warrantyRecord: WarrantyRecord

## 16. Generate Warranty Reminders
- Interface: `getWarrantyReminders(projectId)`
- Output:
  - reminders: Array<{acceptanceCaseId: string; daysToExpiry: number; recipients: string[]; message: string}>

## 17. Error Contract
- Standard error shape:
  - code: string
  - message: string
  - userHint: string
- Required codes:
  - `media_required`
  - `major_defect_unresolved`
  - `acceptance_required_for_payment`
  - `override_two_approvals_required`
  - `immutable_history_violation`
  - `warranty_contact_missing`
  - `closeout_artifact_missing`
