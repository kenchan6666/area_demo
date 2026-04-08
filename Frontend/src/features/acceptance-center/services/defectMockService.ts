import type { DefectServiceAdapter } from './interfaces'
import { appendAcceptanceEvent } from '../state/eventTimeline'
import { assertMutable } from '../state/immutabilityGuards'
import { readDb, writeDb } from '../state/mockDb'

function mediaRequiredError(): Error & { code: string } {
  const err = new Error('Each defect requires at least one media evidence item.') as Error & {
    code: string
  }
  err.code = 'media_required'
  return err
}

export const defectMockService: DefectServiceAdapter = {
  async createDefect(acceptanceCaseId, payload) {
    if (!payload.media.length) {
      throw mediaRequiredError()
    }

    const next = writeDb((draft) => {
      assertMutable(draft.acceptanceCase)
      const now = new Date().toISOString()
      const defectId = `defect-${draft.defects.length + 1}`
      draft.defects.push({
        defectId,
        acceptanceCaseId,
        room: payload.room,
        category: payload.category,
        description: payload.description,
        severity: payload.severity,
        status: 'open',
        repairDeadline: payload.repairDeadline,
        assigneeId: payload.assigneeId,
        createdAt: now,
        updatedAt: now,
      })

      payload.media.forEach((item) => {
        draft.media.push({
          mediaId: `media-${draft.media.length + 1}`,
          defectId,
          mediaType: item.mediaType,
          uri: item.uri,
          uploadedBy: 'owner-001',
          capturedAt: item.capturedAt,
          uploadedAt: now,
        })
      })
    })

    const defect = next.defects[next.defects.length - 1]
    const media = next.media.filter((item) => item.defectId === defect.defectId)

    appendAcceptanceEvent({
      acceptanceCaseId,
      actorId: 'owner-001',
      eventType: 'defect_created',
      eventDetail: defect.defectId,
      occurredAt: new Date().toISOString(),
    })

    return { defect, media }
  },

  async updateDefectStatus(defectId, status, contractorResponse) {
    const next = writeDb((draft) => {
      assertMutable(draft.acceptanceCase)
      const idx = draft.defects.findIndex((item) => item.defectId === defectId)
      if (idx < 0) {
        throw new Error('Defect not found')
      }
      draft.defects[idx] = {
        ...draft.defects[idx],
        status,
        contractorResponse,
        updatedAt: new Date().toISOString(),
      }
    })

    const defect = next.defects.find((item) => item.defectId === defectId)
    if (!defect) {
      throw new Error('Defect not found')
    }

    const historyEvent = appendAcceptanceEvent({
      acceptanceCaseId: defect.acceptanceCaseId,
      actorId: 'contractor-001',
      eventType: 'defect_status_changed',
      eventDetail: `${defectId}:${status}`,
      occurredAt: new Date().toISOString(),
    })

    return { defect, historyEvent }
  },

  async waiveMajorDefect(defectId, reason, approverId) {
    const snapshot = readDb()
    const defect = snapshot.defects.find((item) => item.defectId === defectId)
    if (!defect) {
      throw new Error('Defect not found')
    }
    if (defect.severity !== 'major') {
      throw new Error('Only major defects are waiver-eligible.')
    }

    const next = writeDb((draft) => {
      draft.waivers.push({
        waiverId: `waiver-${draft.waivers.length + 1}`,
        defectId,
        approverId,
        reason,
        waivedAt: new Date().toISOString(),
      })
    })

    const waiver = next.waivers[next.waivers.length - 1]

    appendAcceptanceEvent({
      acceptanceCaseId: defect.acceptanceCaseId,
      actorId: approverId,
      eventType: 'defect_waived',
      eventDetail: `${defectId}:${reason}`,
      occurredAt: new Date().toISOString(),
    })

    return { waiver, defect }
  },
}
