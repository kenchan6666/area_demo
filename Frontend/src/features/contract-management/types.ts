export type ContractRiskLevel = 'green' | 'yellow' | 'red'
export type ContractWorkType = 'hacking' | 'mep' | 'masonry' | 'painting' | 'carpentry' | 'waterproofing'
export type ContractStatus = 'draft' | 'ready_to_sign' | 'partially_signed' | 'active'
export type ContractCaseStatus = 'drafting' | 'in_progress' | 'disputed' | 'completed'
export type EvidenceType = 'contract' | 'quotation' | 'receipt' | 'photo' | 'video' | 'chat_log'
export type ReminderTriggerType = 'delay' | 'payment_ratio' | 'quality' | 'abandonment' | 'structure'

export type ContractCaseRecord = {
  caseId: string
  projectId: string
  ownerId: string
  contractorId: string
  title: string
  status: ContractCaseStatus
}

export type ContractVersionRecord = {
  contractId: string
  versionNo: number
  status: ContractStatus
  createdAt: string
}

export type SignatureRecord = {
  partyRole: 'owner' | 'contractor'
  signed: boolean
  signedAt: string | null
}

export type ScopeItemRecord = {
  scopeItemId: string
  roomName: string
  workType: ContractWorkType
  included: boolean
}

export type PaymentMilestoneRecord = {
  paymentId: string
  label: string
  percentage: number
  cumulativePercentage: number
}

export type ClauseFindingRecord = {
  findingId: string
  clauseKey: string
  riskLevel: ContractRiskLevel
  explanation: string
  suggestion: string
}

export type QuoteFindingRecord = {
  varianceId: string
  itemName: string
  varianceType: 'high' | 'low' | 'missing'
  riskLevel: ContractRiskLevel
  referenceRangeMinHKD?: number
  referenceRangeMaxHKD?: number
}

export type ProgressReminderRecord = {
  reminderId: string
  triggerType: ReminderTriggerType
  thresholdDays: number
  customThresholdDays?: number
  severity: Extract<ContractRiskLevel, 'yellow' | 'red'>
  message: string
  createdAt: string
}

export type StructureAlertRecord = {
  alertId: string
  structureInvolved: boolean
  requiresAuthorityApproval: boolean
  requiresRegisteredContractor: boolean
  legalNotice: string
}

export type EvidenceItemRecord = {
  evidenceId: string
  type: EvidenceType
  uploaderId: string
  visibleToCaseRoles: boolean
  canEdit: boolean
  canDelete: boolean
  retentionUntil: string
}

export type EvidenceBundleRecord = {
  bundleId: string
  generatedAt: string
  summary: {
    caseTitle: string
    disputeStage: string
    evidenceCountByType: Record<string, number>
    timelineEntries: Array<{ date: string; event: string }>
  }
  exportStatus: 'ready'
}

export type ContractWorkspace = {
  metadata: {
    appliedVersion: 'v1'
    generatedAt: string
  }
  case: ContractCaseRecord
  activeContract: ContractVersionRecord
  signatures: SignatureRecord[]
  scopeItems: ScopeItemRecord[]
  paymentMilestones: PaymentMilestoneRecord[]
  clauseFindings: ClauseFindingRecord[]
  quoteFindings: QuoteFindingRecord[]
  reminders: ProgressReminderRecord[]
  structureAlert: StructureAlertRecord | null
  variationOrders: VariationOrderRecord[]
}

export type SaveContractDraftPayload = {
  scopeItems: ScopeItemRecord[]
  paymentMilestones: PaymentMilestoneRecord[]
  clauseEdits: Record<string, string>
  materialSpecs: Record<string, string>
  warrantyMonths: number
  insuranceText: string
  disputePath: string[]
}

export type PaymentRiskAcknowledgment = {
  contractId: string
  acknowledgedBy: string
  reason: string
  acknowledgedAt: string
}

export type ContractServiceError = {
  code:
    | 'missing_required_clause'
    | 'payment_ack_required'
    | 'signature_incomplete'
    | 'permission_denied'
    | 'retention_policy_violation'
  message: string
  userHint: string
}

export type VariationOrderRecord = {
  orderId: string
  contractId: string
  type: 'addition' | 'reduction'
  description: string
  amountHKD: number
  approvedBy: 'owner' | 'contractor' | 'both' | 'pending'
  createdAt: string
}