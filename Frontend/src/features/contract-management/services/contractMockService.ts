import { appendAuditEvent } from './auditTrail'
import type { ContractServiceAdapter } from './contractServiceAdapter'
import { CONTRACT_WORKSPACE_FIXTURE } from '../mock/contractWorkspace.fixture'
import type { ContractWorkspace, PaymentRiskAcknowledgment, SaveContractDraftPayload, VariationOrderRecord } from '../types'

let workspaceState: ContractWorkspace = structuredClone(CONTRACT_WORKSPACE_FIXTURE)
let paymentAcknowledgment: PaymentRiskAcknowledgment | null = null
let variationOrders: VariationOrderRecord[] = []

function cloneWorkspace() {
  return structuredClone(workspaceState)
}

function hasPaymentRisk(workspace: ContractWorkspace) {
  return workspace.paymentMilestones.some((item) => item.cumulativePercentage > 60 || item.percentage > 60)
}

function hasMissingClause(payload: SaveContractDraftPayload) {
  return !payload.insuranceText.trim() || payload.warrantyMonths <= 0 || payload.disputePath.length === 0
}

export const contractMockService: ContractServiceAdapter = {
  async getContractWorkspace(caseId) {
    if (workspaceState.case.caseId !== caseId) {
      workspaceState = {
        ...cloneWorkspace(),
        case: { ...cloneWorkspace().case, caseId },
      }
    }
    return cloneWorkspace()
  },

  async saveContractDraft(contractId, payload) {
    const validationErrors: string[] = []
    if (hasMissingClause(payload)) {
      validationErrors.push('missing_required_clause')
    }

    workspaceState = {
      ...workspaceState,
      activeContract: {
        ...workspaceState.activeContract,
        contractId,
        status: validationErrors.length ? 'draft' : 'ready_to_sign',
      },
      scopeItems: payload.scopeItems,
      paymentMilestones: payload.paymentMilestones,
    }

    appendAuditEvent({
      caseId: workspaceState.case.caseId,
      actorId: workspaceState.case.ownerId,
      actionType: 'create_draft',
      actionDetail: 'Saved contract draft in mock workspace',
      occurredAt: new Date().toISOString(),
    })

    return {
      contract: workspaceState.activeContract,
      validationErrors,
    }
  },

  async acknowledgePaymentRisk(contractId, reason) {
    paymentAcknowledgment = {
      contractId,
      acknowledgedBy: workspaceState.case.ownerId,
      reason,
      acknowledgedAt: new Date().toISOString(),
    }

    appendAuditEvent({
      caseId: workspaceState.case.caseId,
      actorId: workspaceState.case.ownerId,
      actionType: 'risk_ack',
      actionDetail: reason,
      occurredAt: paymentAcknowledgment.acknowledgedAt,
    })

    return {
      acknowledgment: paymentAcknowledgment,
      signEligibility: !hasPaymentRisk(workspaceState) || Boolean(paymentAcknowledgment?.reason.trim()),
    }
  },

  async signContract(contractId, partyRole) {
    const signAt = new Date().toISOString()
    const signatures = workspaceState.signatures.map((signature) =>
      signature.partyRole === partyRole ? { ...signature, signed: true, signedAt: signAt } : signature,
    )
    const hasBothSignatures = signatures.every((signature) => signature.signed)
    const requiresAck = hasPaymentRisk(workspaceState)
    const canActivate = hasBothSignatures && (!requiresAck || Boolean(paymentAcknowledgment?.reason.trim()))

    workspaceState = {
      ...workspaceState,
      activeContract: {
        ...workspaceState.activeContract,
        contractId,
        status: canActivate ? 'active' : hasBothSignatures ? 'partially_signed' : 'partially_signed',
      },
      signatures,
    }

    appendAuditEvent({
      caseId: workspaceState.case.caseId,
      actorId: partyRole === 'owner' ? workspaceState.case.ownerId : workspaceState.case.contractorId,
      actionType: partyRole === 'owner' ? 'sign_owner' : 'sign_contractor',
      actionDetail: `Mock signature captured for ${partyRole}`,
      occurredAt: signAt,
    })

    return {
      signatures,
      contractStatus: workspaceState.activeContract.status,
      effectiveAt: canActivate ? signAt : null,
    }
  },

  async addVariationOrder(contractId, order) {
    const record: VariationOrderRecord = {
      ...order,
      orderId: `vo-${variationOrders.length + 1}`,
      contractId,
      createdAt: new Date().toISOString(),
    }
    variationOrders = [...variationOrders, record]
    workspaceState = { ...workspaceState, variationOrders }
    appendAuditEvent({
      caseId: workspaceState.case.caseId,
      actorId: workspaceState.case.ownerId,
      actionType: 'add_variation',
      actionDetail: `Variation order ${record.type}: ${record.description} HKD ${record.amountHKD}`,
      occurredAt: record.createdAt,
    })
    return record
  },

  async listVariationOrders(contractId) {
    void contractId
    return [...variationOrders]
  },
}