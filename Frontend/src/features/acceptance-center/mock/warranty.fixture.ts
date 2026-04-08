import type { CloseoutPackageRecord, WarrantyRecord } from '../types/acceptanceCenter.types'

export const WARRANTY_RECORD_FIXTURE: WarrantyRecord = {
  warrantyId: 'warranty-001',
  acceptanceCaseId: 'accept-case-hk-001',
  warrantyStartDate: '2026-04-15',
  warrantyEndDate: '2027-04-14',
  coverageItems: ['Waterproofing', 'Cabinet hinges', 'Electrical points'],
  claimContactName: 'Main Contractor Support',
  claimContactPhone: '+852-3000-8899',
  claimContactEmail: 'support@contractor.example',
  reminderLeadDays: [90, 30, 7],
}

export const CLOSEOUT_PACKAGE_FIXTURE: CloseoutPackageRecord = {
  closeoutPackageId: 'closeout-001',
  acceptanceCaseId: 'accept-case-hk-001',
  generatedAt: '2026-04-15T11:00:00+08:00',
  generatedBy: 'owner-001',
  decisionSnapshot: 'accepted_with_defects',
  checklistSnapshotRef: 'mock://checklist-summary.json',
  defectLedgerRef: 'mock://defect-ledger.json',
  mediaIndexRef: 'mock://media-index.json',
  signatureIndexRef: 'mock://signature-index.json',
  exportFormats: ['pdf', 'project_archive'],
  exportStatus: 'ready',
}
