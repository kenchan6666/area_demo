export const paymentErrorCodes = {
  upfrontCapExceeded: 'upfront_cap_exceeded',
  milestoneSumInvalid: 'milestone_sum_invalid',
  acceptanceRequiredForRelease: 'acceptance_required_for_release',
  majorDefectsBlockFinalPayment: 'major_defects_block_final_payment',
  disputeHoldActive: 'dispute_hold_active',
  homeownerApprovalRequired: 'homeowner_approval_required',
  overrideDualConfirmationRequired: 'override_dual_confirmation_required',
  bankTransferProofRequired: 'bank_transfer_proof_required',
  idempotentReplay: 'idempotent_replay',
  immutableAuditViolation: 'immutable_audit_violation',
  refundAmountExceedsPaid: 'refund_amount_exceeds_paid',
  recurringInstallmentInvalid: 'recurring_installment_invalid',
  riskReasonCodesMissing: 'risk_reason_codes_missing',
} as const

export type PaymentErrorCode = (typeof paymentErrorCodes)[keyof typeof paymentErrorCodes]
