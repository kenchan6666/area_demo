import type { AcceptanceServiceAdapter } from './interfaces'
import { appendAcceptanceEvent } from '../state/eventTimeline'
import { assertMutable } from '../state/immutabilityGuards'
import { readDb, writeDb } from '../state/mockDb'

function summarize() {
  const snapshot = readDb()
  const passCount = snapshot.checklistItems.filter((item) => item.outcome === 'pass').length
  const minorDefectCount = snapshot.checklistItems.filter((item) => item.outcome === 'minor_defect').length
  const majorDefectCount = snapshot.checklistItems.filter((item) => item.outcome === 'major_defect').length
  const notApplicableCount = snapshot.checklistItems.filter((item) => item.outcome === 'not_applicable').length
  return { passCount, minorDefectCount, majorDefectCount, notApplicableCount }
}

export const acceptanceMockService: AcceptanceServiceAdapter = {
  async getAcceptanceDashboard(projectId) {
    const snapshot = readDb()
    const defectsOpen = snapshot.defects.filter((defect) => defect.status !== 'closed')
    const unresolvedMajor = defectsOpen.filter((defect) => defect.severity === 'major').length

    return {
      acceptanceCase: snapshot.acceptanceCase,
      readinessSummary: {
        checklistCompletionPercent: snapshot.checklist.completionPercent,
        openDefectCount: defectsOpen.length,
        unresolvedMajorDefectCount: unresolvedMajor,
        acceptanceReadiness: unresolvedMajor === 0,
      },
      paymentStatus: {
        finalPaymentBlocked: snapshot.retention.releaseState === 'blocked',
        retentionReleaseState: snapshot.retention.releaseState,
      },
      warrantyCountdown: {
        daysToExpiry: projectId ? 180 : null,
      },
    }
  },

  async getInspectionWorkspace() {
    const snapshot = readDb()
    return {
      checklist: snapshot.checklist,
      checklistItems: snapshot.checklistItems,
      defects: snapshot.defects,
      summary: summarize(),
    }
  },

  async updateChecklistItemOutcome(checklistItemId, outcome, note) {
    writeDb((draft) => {
      assertMutable(draft.acceptanceCase)
      const idx = draft.checklistItems.findIndex((item) => item.checklistItemId === checklistItemId)
      if (idx < 0) return
      draft.checklistItems[idx] = {
        ...draft.checklistItems[idx],
        outcome,
        note,
        inspectedAt: new Date().toISOString(),
      }
      const completed = draft.checklistItems.filter((item) => Boolean(item.outcome)).length
      draft.checklist.completionPercent = Math.round((completed / draft.checklistItems.length) * 100)
      draft.acceptanceCase.updatedAt = new Date().toISOString()
    })

    const snapshot = readDb()
    const checklistItem = snapshot.checklistItems.find((item) => item.checklistItemId === checklistItemId)
    if (!checklistItem) {
      throw new Error('Checklist item not found')
    }

    appendAcceptanceEvent({
      acceptanceCaseId: snapshot.acceptanceCase.acceptanceCaseId,
      actorId: 'owner-001',
      eventType: 'checklist_updated',
      eventDetail: `${checklistItemId}:${outcome}`,
      occurredAt: new Date().toISOString(),
    })

    return {
      checklistItem,
      checklistSummary: summarize(),
    }
  },

  async requestAcceptance(acceptanceCaseId, contractorId) {
    const snapshot = writeDb((draft) => {
      assertMutable(draft.acceptanceCase)
      draft.acceptanceCase.acceptanceCaseId = acceptanceCaseId
      draft.acceptanceCase.requestedByContractorAt = new Date().toISOString()
      draft.acceptanceCase.status = 'inspection_in_progress'
      draft.acceptanceCase.updatedAt = draft.acceptanceCase.requestedByContractorAt
    })

    appendAcceptanceEvent({
      acceptanceCaseId,
      actorId: contractorId,
      eventType: 'acceptance_requested',
      eventDetail: 'Contractor requested final acceptance.',
      occurredAt: new Date().toISOString(),
    })

    return snapshot.acceptanceCase
  },

  async recordAcceptanceDecision(acceptanceCaseId, decision, comment) {
    const snapshot = readDb()
    const unresolvedMajor = snapshot.defects.filter(
      (defect) => defect.severity === 'major' && defect.status !== 'closed',
    )
    const unresolvedMajorWithoutWaiver = unresolvedMajor.filter(
      (defect) => !snapshot.waivers.some((waiver) => waiver.defectId === defect.defectId),
    )

    const blockingIssues: string[] = []
    if (decision === 'accepted' && unresolvedMajorWithoutWaiver.length > 0) {
      blockingIssues.push('major_defect_unresolved')
      return {
        acceptanceCase: snapshot.acceptanceCase,
        blockingIssues,
      }
    }

    const next = writeDb((draft) => {
      assertMutable(draft.acceptanceCase)
      draft.acceptanceCase.acceptanceCaseId = acceptanceCaseId
      draft.acceptanceCase.ownerDecision = decision
      draft.acceptanceCase.decisionAt = new Date().toISOString()
      draft.acceptanceCase.status =
        decision === 'accepted'
          ? 'accepted'
          : decision === 'accepted_with_defects'
            ? 'accepted_with_defects'
            : 'reinspection_required'
      draft.acceptanceCase.updatedAt = draft.acceptanceCase.decisionAt
    })

    appendAcceptanceEvent({
      acceptanceCaseId,
      actorId: 'owner-001',
      eventType: 'decision_recorded',
      eventDetail: comment ? `${decision}:${comment}` : decision,
      occurredAt: new Date().toISOString(),
    })

    return {
      acceptanceCase: next.acceptanceCase,
      blockingIssues,
    }
  },

  async addAcceptanceSignature(acceptanceCaseId, signerRole, signerId, decisionAlignment) {
    const next = writeDb((draft) => {
      const now = new Date().toISOString()
      draft.signatures.push({
        signatureId: `sig-${draft.signatures.length + 1}`,
        acceptanceCaseId,
        signerRole,
        signerId,
        decisionAlignment,
        signedAt: now,
      })

      if (signerRole === 'owner' && draft.acceptanceCase.ownerDecision) {
        draft.acceptanceCase.finalSignOffAt = now
        draft.acceptanceCase.immutableAfterSignOff = true
        draft.acceptanceCase.status = 'closed'
      }
    })

    appendAcceptanceEvent({
      acceptanceCaseId,
      actorId: signerId,
      eventType: 'signature_added',
      eventDetail: `${signerRole}:${decisionAlignment}`,
      occurredAt: new Date().toISOString(),
    })

    return next.signatures
  },
}
