import type { CloseoutServiceAdapter } from './interfaces'
import { appendAcceptanceEvent } from '../state/eventTimeline'
import { readDb, writeDb } from '../state/mockDb'

export const closeoutMockService: CloseoutServiceAdapter = {
  async generateCloseoutPackage(acceptanceCaseId) {
    const now = new Date().toISOString()

    const next = writeDb((draft) => {
      draft.closeoutPackage.generatedAt = now
      draft.closeoutPackage.acceptanceCaseId = acceptanceCaseId
      draft.closeoutPackage.decisionSnapshot = draft.acceptanceCase.ownerDecision ?? 'pending'
      draft.closeoutPackage.exportStatus = 'ready'
    })

    appendAcceptanceEvent({
      acceptanceCaseId,
      actorId: 'owner-001',
      eventType: 'closeout_generated',
      eventDetail: next.closeoutPackage.closeoutPackageId,
      occurredAt: now,
    })

    return {
      closeoutPackage: next.closeoutPackage,
      includeSummary: {
        checklistIncluded: true,
        defectsIncluded: next.defects.length > 0,
        mediaIncluded: next.media.length > 0,
        timestampsIncluded: true,
        signaturesIncluded: next.signatures.length > 0,
      },
    }
  },

  async exportCloseoutPackage(closeoutPackageId, format) {
    return {
      exportRef: `mock://${closeoutPackageId}.${format === 'pdf' ? 'pdf' : 'zip'}`,
      status: 'ready' as const,
    }
  },

  async saveWarrantyHandover(acceptanceCaseId, payload) {
    if (!payload.claimContactEmail && !payload.claimContactPhone) {
      const err = new Error('Warranty claim contact requires phone or email.') as Error & { code: string }
      err.code = 'warranty_contact_missing'
      throw err
    }

    const next = writeDb((draft) => {
      draft.warranty = {
        warrantyId: draft.warranty.warrantyId,
        acceptanceCaseId,
        ...payload,
      }
    })

    return next.warranty
  },

  async getWarrantyReminders(projectId) {
    const snapshot = readDb()
    if (!projectId) return []

    return snapshot.warranty.reminderLeadDays.map((daysToExpiry) => {
      appendAcceptanceEvent({
        acceptanceCaseId: snapshot.acceptanceCase.acceptanceCaseId,
        actorId: 'system',
        eventType: 'warranty_reminder_sent',
        eventDetail: String(daysToExpiry),
        occurredAt: new Date().toISOString(),
      })
      return {
        acceptanceCaseId: snapshot.acceptanceCase.acceptanceCaseId,
        daysToExpiry,
        recipients: ['owner-001', 'contractor-001'],
        message: `Warranty expiry in ${daysToExpiry} days`,
      }
    })
  },
}
