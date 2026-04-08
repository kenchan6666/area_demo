import type {
  ChecklistItemRecord,
  InspectionChecklistRecord,
} from '../types/acceptanceCenter.types'

export const INSPECTION_CHECKLIST_FIXTURE: InspectionChecklistRecord = {
  checklistId: 'checklist-001',
  acceptanceCaseId: 'accept-case-hk-001',
  checklistVersion: 'v1',
  completionPercent: 0,
  passCount: 0,
  minorDefectCount: 0,
  majorDefectCount: 0,
  notApplicableCount: 0,
}

export const CHECKLIST_ITEMS_FIXTURE: ChecklistItemRecord[] = [
  {
    checklistItemId: 'item-001',
    checklistId: 'checklist-001',
    room: 'Living Room',
    tradeCategory: 'painting',
    outcome: 'pass',
    inspectedBy: 'owner-001',
    inspectedAt: '2026-04-01T10:00:00+08:00',
  },
  {
    checklistItemId: 'item-002',
    checklistId: 'checklist-001',
    room: 'Bathroom',
    tradeCategory: 'waterproofing',
    outcome: 'major_defect',
    inspectedBy: 'owner-001',
    inspectedAt: '2026-04-01T10:05:00+08:00',
  },
  {
    checklistItemId: 'item-003',
    checklistId: 'checklist-001',
    room: 'Kitchen',
    tradeCategory: 'cabinetry',
    outcome: 'minor_defect',
    inspectedBy: 'owner-001',
    inspectedAt: '2026-04-01T10:08:00+08:00',
  },
]
