export type AcceptanceCaseStatus =
  | 'not_ready'
  | 'inspection_in_progress'
  | 'accepted_with_defects'
  | 'accepted'
  | 'rejected'
  | 'reinspection_required'
  | 'closed'

export type ChecklistOutcome = 'pass' | 'minor_defect' | 'major_defect' | 'not_applicable'
export type DefectSeverity = 'minor' | 'major'
export type DefectStatus = 'open' | 'in_repair' | 'pending_recheck' | 'closed'
export type AcceptanceDecision = 'accepted' | 'accepted_with_defects' | 'rejected'
export type SignerRole = 'owner' | 'contractor' | 'inspector' | 'legal_reviewer' | 'admin_finance'

export type AcceptanceCaseRecord = {
  acceptanceCaseId: string
  projectId: string
  status: AcceptanceCaseStatus
  requestedByContractorAt: string | null
  ownerDecision: AcceptanceDecision | null
  decisionAt: string | null
  finalSignOffAt: string | null
  immutableAfterSignOff: boolean
  createdAt: string
  updatedAt: string
}

export type InspectionChecklistRecord = {
  checklistId: string
  acceptanceCaseId: string
  checklistVersion: string
  completionPercent: number
  passCount: number
  minorDefectCount: number
  majorDefectCount: number
  notApplicableCount: number
}

export type ChecklistItemRecord = {
  checklistItemId: string
  checklistId: string
  room: string
  tradeCategory:
    | 'wall_finish'
    | 'painting'
    | 'tiling'
    | 'waterproofing'
    | 'electrical_points'
    | 'plumbing_points'
    | 'carpentry'
    | 'cabinetry'
    | 'fixtures_fittings'
    | 'cleaning_handover'
  outcome: ChecklistOutcome
  note?: string
  inspectedBy: string
  inspectedAt: string
}

export type DefectItemRecord = {
  defectId: string
  acceptanceCaseId: string
  linkedChecklistItemId?: string
  room: string
  category: string
  description: string
  severity: DefectSeverity
  status: DefectStatus
  repairDeadline: string
  assigneeId: string
  contractorResponse?: string
  createdAt: string
  updatedAt: string
}

export type DefectMediaRecord = {
  mediaId: string
  defectId: string
  mediaType: 'photo' | 'video'
  uri: string
  uploadedBy: string
  capturedAt: string
  uploadedAt: string
}

export type DefectWaiverRecord = {
  waiverId: string
  defectId: string
  approverId: string
  reason: string
  waivedAt: string
}

export type AcceptanceSignatureRecord = {
  signatureId: string
  acceptanceCaseId: string
  signerRole: SignerRole
  signerId: string
  decisionAlignment: AcceptanceDecision | 'override_approval'
  signedAt: string
}

export type RetentionRecord = {
  retentionId: string
  acceptanceCaseId: string
  finalPaymentAmount: number
  retentionHeldAmount: number
  retentionReleasedAmount: number
  releaseState: 'blocked' | 'partial_released' | 'fully_released'
  blockedReason?: string
  overrideRequestedBy?: string
  overrideRequestedAt?: string
  ownerOverrideApprovedAt?: string
  adminFinanceOverrideApprovedAt?: string
}

export type WarrantyRecord = {
  warrantyId: string
  acceptanceCaseId: string
  warrantyStartDate: string
  warrantyEndDate: string
  coverageItems: string[]
  claimContactName: string
  claimContactPhone?: string
  claimContactEmail?: string
  reminderLeadDays: number[]
}

export type CloseoutPackageRecord = {
  closeoutPackageId: string
  acceptanceCaseId: string
  generatedAt: string
  generatedBy: string
  decisionSnapshot: string
  checklistSnapshotRef: string
  defectLedgerRef: string
  mediaIndexRef: string
  signatureIndexRef: string
  exportFormats: Array<'pdf' | 'project_archive'>
  exportStatus: 'ready' | 'failed'
}

export type AcceptanceEventRecord = {
  eventId: string
  acceptanceCaseId: string
  actorId: string
  eventType:
    | 'checklist_updated'
    | 'defect_created'
    | 'defect_status_changed'
    | 'defect_waived'
    | 'acceptance_requested'
    | 'decision_recorded'
    | 'signature_added'
    | 'retention_release_attempted'
    | 'retention_release_blocked'
    | 'override_requested'
    | 'override_approved_owner'
    | 'override_approved_admin_finance'
    | 'closeout_generated'
    | 'warranty_reminder_sent'
  eventDetail: string
  occurredAt: string
}

export type AcceptanceDashboard = {
  acceptanceCase: AcceptanceCaseRecord
  readinessSummary: {
    checklistCompletionPercent: number
    openDefectCount: number
    unresolvedMajorDefectCount: number
    acceptanceReadiness: boolean
  }
  paymentStatus: {
    finalPaymentBlocked: boolean
    retentionReleaseState: RetentionRecord['releaseState']
  }
  warrantyCountdown: {
    daysToExpiry: number | null
  }
}

export type InspectionWorkspace = {
  checklist: InspectionChecklistRecord
  checklistItems: ChecklistItemRecord[]
  defects: DefectItemRecord[]
  summary: {
    passCount: number
    minorDefectCount: number
    majorDefectCount: number
    notApplicableCount: number
  }
}

export type AcceptanceCenterError = {
  code:
    | 'media_required'
    | 'major_defect_unresolved'
    | 'acceptance_required_for_payment'
    | 'override_two_approvals_required'
    | 'immutable_history_violation'
    | 'warranty_contact_missing'
    | 'closeout_artifact_missing'
  message: string
  userHint: string
}
