import type {
  AcceptanceCaseRecord,
  AcceptanceDashboard,
  AcceptanceDecision,
  AcceptanceEventRecord,
  AcceptanceSignatureRecord,
  ChecklistItemRecord,
  ChecklistOutcome,
  CloseoutPackageRecord,
  DefectItemRecord,
  DefectMediaRecord,
  DefectStatus,
  DefectWaiverRecord,
  InspectionWorkspace,
  RetentionRecord,
  SignerRole,
  WarrantyRecord,
} from '../types/acceptanceCenter.types'

export type AcceptanceServiceAdapter = {
  getAcceptanceDashboard: (projectId: string) => Promise<AcceptanceDashboard>
  getInspectionWorkspace: (acceptanceCaseId: string) => Promise<InspectionWorkspace>
  updateChecklistItemOutcome: (
    checklistItemId: string,
    outcome: ChecklistOutcome,
    note?: string,
  ) => Promise<{ checklistItem: ChecklistItemRecord; checklistSummary: InspectionWorkspace['summary'] }>
  requestAcceptance: (acceptanceCaseId: string, contractorId: string) => Promise<AcceptanceCaseRecord>
  recordAcceptanceDecision: (
    acceptanceCaseId: string,
    decision: AcceptanceDecision,
    comment?: string,
  ) => Promise<{ acceptanceCase: AcceptanceCaseRecord; blockingIssues: string[] }>
  addAcceptanceSignature: (
    acceptanceCaseId: string,
    signerRole: SignerRole,
    signerId: string,
    decisionAlignment: AcceptanceSignatureRecord['decisionAlignment'],
  ) => Promise<AcceptanceSignatureRecord[]>
}

export type DefectServiceAdapter = {
  createDefect: (
    acceptanceCaseId: string,
    payload: {
      room: string
      category: string
      description: string
      severity: DefectItemRecord['severity']
      repairDeadline: string
      assigneeId: string
      media: Array<{ mediaType: 'photo' | 'video'; uri: string; capturedAt: string }>
    },
  ) => Promise<{ defect: DefectItemRecord; media: DefectMediaRecord[] }>
  updateDefectStatus: (
    defectId: string,
    status: DefectStatus,
    contractorResponse?: string,
  ) => Promise<{ defect: DefectItemRecord; historyEvent: AcceptanceEventRecord }>
  waiveMajorDefect: (defectId: string, reason: string, approverId: string) => Promise<{ waiver: DefectWaiverRecord; defect: DefectItemRecord }>
}

export type RetentionServiceAdapter = {
  evaluatePaymentRelease: (
    acceptanceCaseId: string,
  ) => Promise<{ canReleaseFinalPayment: boolean; retentionReleaseState: RetentionRecord['releaseState']; reasons: string[] }>
  requestManualReleaseOverride: (
    acceptanceCaseId: string,
    requestorId: string,
    reason: string,
  ) => Promise<{ overrideRequestId: string; state: 'pending_approvals' }>
  approveManualReleaseOverride: (
    overrideRequestId: string,
    approverRole: 'owner' | 'admin_finance',
    approverId: string,
  ) => Promise<{
    approvalState: 'pending_approvals' | 'approved'
    approvals: { ownerApprovedAt: string | null; adminFinanceApprovedAt: string | null }
  }>
}

export type CloseoutServiceAdapter = {
  generateCloseoutPackage: (acceptanceCaseId: string) => Promise<{
    closeoutPackage: CloseoutPackageRecord
    includeSummary: {
      checklistIncluded: boolean
      defectsIncluded: boolean
      mediaIncluded: boolean
      timestampsIncluded: boolean
      signaturesIncluded: boolean
    }
  }>
  exportCloseoutPackage: (closeoutPackageId: string, format: 'pdf' | 'project_archive') => Promise<{ exportRef: string; status: 'ready' | 'failed' }>
  saveWarrantyHandover: (
    acceptanceCaseId: string,
    payload: Omit<WarrantyRecord, 'warrantyId' | 'acceptanceCaseId'>,
  ) => Promise<WarrantyRecord>
  getWarrantyReminders: (
    projectId: string,
  ) => Promise<Array<{ acceptanceCaseId: string; daysToExpiry: number; recipients: string[]; message: string }>>
}
