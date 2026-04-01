import {
  CONTRACT_MANAGEMENT_DEFAULT_CASE_ID,
  CONTRACT_RISK_LEVELS,
  CONTRACT_WORK_TYPES,
} from '../constants'
import type { ContractWorkspace } from '../types'

type ContractRiskLevel = (typeof CONTRACT_RISK_LEVELS)[number]
type ContractWorkType = (typeof CONTRACT_WORK_TYPES)[number]

export const CONTRACT_WORKSPACE_FIXTURE: ContractWorkspace = {
  metadata: {
    appliedVersion: 'v1',
    generatedAt: '2026-03-30T10:00:00+08:00',
  },
  case: {
    caseId: CONTRACT_MANAGEMENT_DEFAULT_CASE_ID,
    projectId: 'proj-hk-001',
    ownerId: 'owner-hk-001',
    contractorId: 'contractor-hk-001',
    title: '九龍灣單位翻新合約',
    status: 'drafting',
  },
  activeContract: {
    contractId: 'contract-hk-001',
    versionNo: 1,
    status: 'draft',
    createdAt: '2026-03-30T10:00:00+08:00',
  },
  signatures: [
    { partyRole: 'owner', signed: false, signedAt: null },
    { partyRole: 'contractor', signed: false, signedAt: null },
  ],
  scopeItems: [
    { scopeItemId: 'scope-1', roomName: '客飯廳', workType: 'painting', included: true },
    { scopeItemId: 'scope-2', roomName: '廚房', workType: 'mep', included: true },
    { scopeItemId: 'scope-3', roomName: '浴室', workType: 'waterproofing', included: true },
  ],
  paymentMilestones: [
    { paymentId: 'pay-1', label: '簽約首期', percentage: 30, cumulativePercentage: 30 },
    { paymentId: 'pay-2', label: '中期工程', percentage: 40, cumulativePercentage: 70 },
  ],
  clauseFindings: [
    {
      findingId: 'finding-1',
      clauseKey: 'delay_penalty',
      riskLevel: 'yellow',
      explanation: '延誤賠償條款尚未明確填寫每日金額。',
      suggestion: '補充每日延誤賠償計算方式及上限。',
    },
  ],
  quoteFindings: [
    {
      varianceId: 'variance-1',
      itemName: '防水工程',
      varianceType: 'missing',
      riskLevel: 'red',
      referenceRangeMinHKD: 8000,
      referenceRangeMaxHKD: 15000,
    },
  ],
  reminders: [
    {
      reminderId: 'reminder-1',
      triggerType: 'delay',
      thresholdDays: 3,
      severity: 'yellow',
      message: '工程進度已超過預設 3 日門檻，建議立即書面確認延誤原因。',
      createdAt: '2026-03-30T10:00:00+08:00',
    },
  ],
  structureAlert: {
    alertId: 'structure-1',
    structureInvolved: true,
    requiresAuthorityApproval: true,
    requiresRegisteredContractor: true,
    legalNotice: '涉及結構工程，必須先獲批及由註冊承建商施工。',
  },
  variationOrders: [],
}