import { SUPPORTED_EWALLETS, SUPPORTED_PAYMENT_METHODS } from '../constants'
import type {
  DisputeCase,
  PaymentAttempt,
  PaymentGatewayTransaction,
  PaymentMethod,
  PaymentMilestone,
  ProjectPaymentPlan,
  RefundRequest,
} from '../types/payments.types'

export interface PaymentWorkspaceResponse {
  paymentPlan: ProjectPaymentPlan
  milestones: PaymentMilestone[]
  budgetSummary: {
    totalValue: number
    paidValue: number
    remainingValue: number
    riskLevel: 'low' | 'medium' | 'high'
    riskReasonCodes: string[]
    highRiskPrecompletionPercent: boolean
  }
  reminders: string[]
}

export interface ExecutePaymentPayload {
  method: PaymentMethod
  amount: number
  idempotencyKey: string
  bankTransferProof?: Array<{ fileName: string; fileRef: string }>
}

export interface ExecutePaymentResponse {
  paymentAttempt: PaymentAttempt
  gatewayTransaction: PaymentGatewayTransaction | null
  nextActions: string[]
}

export interface ExecuteRecurringResponse {
  attempts: PaymentAttempt[]
  recurringGroupId: string
  sequenceStatus: 'pending' | 'partial' | 'completed' | 'failed'
}

export interface PaymentsContractMap {
  getPaymentWorkspace: (projectId: string) => Promise<PaymentWorkspaceResponse>
  requestMilestoneRelease: (milestoneId: string, contractorId: string) => Promise<{ milestone: PaymentMilestone }>
  approveMilestoneRelease: (milestoneId: string, ownerId: string, note?: string) => Promise<{ milestone: PaymentMilestone }>
  executePayment: (milestoneId: string, payload: ExecutePaymentPayload) => Promise<ExecutePaymentResponse>
  executeRecurringPayments: (
    milestoneId: string,
    payload: {
      method: PaymentMethod
      totalAmount: number
      installmentCount: number
      scheduleMode: 'immediate' | 'staged'
      idempotencyKey: string
    },
  ) => Promise<ExecuteRecurringResponse>
  openDispute: (milestoneId: string, payload: Pick<DisputeCase, 'reasonCategory' | 'summary'>) => Promise<DisputeCase>
  createRefundRequest: (
    milestoneId: string,
    payload: Pick<RefundRequest, 'refundType' | 'requestedAmount' | 'reason'>,
  ) => Promise<RefundRequest>
}

export const paymentContractConfig = {
  supportedMethods: SUPPORTED_PAYMENT_METHODS,
  supportedEwallets: [...SUPPORTED_EWALLETS],
}
