import type { RetentionServiceAdapter } from './interfaces'
import { appendAcceptanceEvent } from '../state/eventTimeline'
import { readDb, writeDb } from '../state/mockDb'

const overrideRequests = new Map<
  string,
  {
    acceptanceCaseId: string
    reason: string
    requestorId: string
    ownerApprovedAt: string | null
    adminFinanceApprovedAt: string | null
  }
>()

export const retentionMockService: RetentionServiceAdapter = {
  async evaluatePaymentRelease(acceptanceCaseId) {
    const snapshot = readDb()
    const reasons: string[] = []
    const hasAccepted =
      snapshot.acceptanceCase.ownerDecision === 'accepted' ||
      snapshot.acceptanceCase.ownerDecision === 'accepted_with_defects'

    const unresolvedMajor = snapshot.defects.filter(
      (defect) => defect.severity === 'major' && defect.status !== 'closed',
    )
    const majorWithoutWaiver = unresolvedMajor.filter(
      (defect) => !snapshot.waivers.some((waiver) => waiver.defectId === defect.defectId),
    )

    const req = Array.from(overrideRequests.values()).find((item) => item.acceptanceCaseId === acceptanceCaseId)
    const hasOverride = Boolean(req?.ownerApprovedAt && req?.adminFinanceApprovedAt)

    if (!hasAccepted && !hasOverride) reasons.push('acceptance_required_for_payment')
    if (majorWithoutWaiver.length > 0) reasons.push('major_defect_unresolved')

    const canReleaseFinalPayment = reasons.length === 0

    writeDb((draft) => {
      draft.retention.releaseState = canReleaseFinalPayment
        ? draft.retention.retentionHeldAmount > 0
          ? 'partial_released'
          : 'fully_released'
        : 'blocked'
      draft.retention.blockedReason = reasons[0]
    })

    appendAcceptanceEvent({
      acceptanceCaseId,
      actorId: 'owner-001',
      eventType: canReleaseFinalPayment ? 'retention_release_attempted' : 'retention_release_blocked',
      eventDetail: reasons.join(',') || 'ok',
      occurredAt: new Date().toISOString(),
    })

    const updated = readDb()

    return {
      canReleaseFinalPayment,
      retentionReleaseState: updated.retention.releaseState,
      reasons,
    }
  },

  async requestManualReleaseOverride(acceptanceCaseId, requestorId, reason) {
    const overrideRequestId = `override-${overrideRequests.size + 1}`
    overrideRequests.set(overrideRequestId, {
      acceptanceCaseId,
      reason,
      requestorId,
      ownerApprovedAt: null,
      adminFinanceApprovedAt: null,
    })

    writeDb((draft) => {
      draft.retention.overrideRequestedBy = requestorId
      draft.retention.overrideRequestedAt = new Date().toISOString()
    })

    appendAcceptanceEvent({
      acceptanceCaseId,
      actorId: requestorId,
      eventType: 'override_requested',
      eventDetail: reason,
      occurredAt: new Date().toISOString(),
    })

    return { overrideRequestId, state: 'pending_approvals' as const }
  },

  async approveManualReleaseOverride(overrideRequestId, approverRole, approverId) {
    const request = overrideRequests.get(overrideRequestId)
    if (!request) {
      throw new Error('Override request not found')
    }

    const now = new Date().toISOString()
    if (approverRole === 'owner') {
      request.ownerApprovedAt = now
    }
    if (approverRole === 'admin_finance') {
      request.adminFinanceApprovedAt = now
    }

    overrideRequests.set(overrideRequestId, request)

    writeDb((draft) => {
      draft.retention.ownerOverrideApprovedAt = request.ownerApprovedAt ?? undefined
      draft.retention.adminFinanceOverrideApprovedAt = request.adminFinanceApprovedAt ?? undefined
    })

    appendAcceptanceEvent({
      acceptanceCaseId: request.acceptanceCaseId,
      actorId: approverId,
      eventType:
        approverRole === 'owner' ? 'override_approved_owner' : 'override_approved_admin_finance',
      eventDetail: overrideRequestId,
      occurredAt: now,
    })

    return {
      approvalState:
        request.ownerApprovedAt && request.adminFinanceApprovedAt ? 'approved' : ('pending_approvals' as const),
      approvals: {
        ownerApprovedAt: request.ownerApprovedAt,
        adminFinanceApprovedAt: request.adminFinanceApprovedAt,
      },
    }
  },
}
