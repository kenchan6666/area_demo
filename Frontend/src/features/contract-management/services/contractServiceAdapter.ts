import type {
  ContractWorkspace,
  PaymentRiskAcknowledgment,
  SaveContractDraftPayload,
  SignatureRecord,
  VariationOrderRecord,
} from '../types'

export type SaveContractDraftResult = {
  contract: ContractWorkspace['activeContract']
  validationErrors: string[]
}

export type SignContractResult = {
  signatures: SignatureRecord[]
  contractStatus: ContractWorkspace['activeContract']['status']
  effectiveAt: string | null
}

export type ContractServiceAdapter = {
  getContractWorkspace: (caseId: string) => Promise<ContractWorkspace>
  saveContractDraft: (contractId: string, payload: SaveContractDraftPayload) => Promise<SaveContractDraftResult>
  acknowledgePaymentRisk: (contractId: string, reason: string) => Promise<{
    acknowledgment: PaymentRiskAcknowledgment
    signEligibility: boolean
  }>
  signContract: (contractId: string, partyRole: 'owner' | 'contractor') => Promise<SignContractResult>
  addVariationOrder: (contractId: string, order: Omit<VariationOrderRecord, 'orderId' | 'createdAt' | 'contractId'>) => Promise<VariationOrderRecord>
  listVariationOrders: (contractId: string) => Promise<VariationOrderRecord[]>
}