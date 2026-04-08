import type { DefectItemRecord, DefectMediaRecord, DefectWaiverRecord } from '../types/acceptanceCenter.types'

export const DEFECT_ITEMS_FIXTURE: DefectItemRecord[] = [
  {
    defectId: 'defect-001',
    acceptanceCaseId: 'accept-case-hk-001',
    linkedChecklistItemId: 'item-002',
    room: 'Bathroom',
    category: 'waterproofing',
    description: 'Water seepage observed near shower curb.',
    severity: 'major',
    status: 'open',
    repairDeadline: '2026-04-10',
    assigneeId: 'contractor-001',
    createdAt: '2026-04-01T10:12:00+08:00',
    updatedAt: '2026-04-01T10:12:00+08:00',
  },
  {
    defectId: 'defect-002',
    acceptanceCaseId: 'accept-case-hk-001',
    linkedChecklistItemId: 'item-003',
    room: 'Kitchen',
    category: 'cabinetry',
    description: 'Cabinet edge finishing not aligned.',
    severity: 'minor',
    status: 'in_repair',
    repairDeadline: '2026-04-08',
    assigneeId: 'contractor-001',
    contractorResponse: 'Rework scheduled for tomorrow.',
    createdAt: '2026-04-01T10:15:00+08:00',
    updatedAt: '2026-04-02T09:00:00+08:00',
  },
]

export const DEFECT_MEDIA_FIXTURE: DefectMediaRecord[] = [
  {
    mediaId: 'media-001',
    defectId: 'defect-001',
    mediaType: 'photo',
    uri: 'mock://bathroom-seepage-1.jpg',
    uploadedBy: 'owner-001',
    capturedAt: '2026-04-01T10:11:00+08:00',
    uploadedAt: '2026-04-01T10:12:10+08:00',
  },
]

export const DEFECT_WAIVERS_FIXTURE: DefectWaiverRecord[] = []
