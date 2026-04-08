import {
  ACCEPTANCE_CASE_FIXTURE,
  ACCEPTANCE_SIGNATURES_FIXTURE,
  RETENTION_RECORD_FIXTURE,
} from '../mock/acceptanceCase.fixture'
import { CHECKLIST_ITEMS_FIXTURE, INSPECTION_CHECKLIST_FIXTURE } from '../mock/checklist.fixture'
import { DEFECT_ITEMS_FIXTURE, DEFECT_MEDIA_FIXTURE, DEFECT_WAIVERS_FIXTURE } from '../mock/defects.fixture'
import { CLOSEOUT_PACKAGE_FIXTURE, WARRANTY_RECORD_FIXTURE } from '../mock/warranty.fixture'
import type {
  AcceptanceCaseRecord,
  AcceptanceSignatureRecord,
  ChecklistItemRecord,
  CloseoutPackageRecord,
  DefectItemRecord,
  DefectMediaRecord,
  DefectWaiverRecord,
  InspectionChecklistRecord,
  RetentionRecord,
  WarrantyRecord,
} from '../types/acceptanceCenter.types'

export type AcceptanceMockDb = {
  acceptanceCase: AcceptanceCaseRecord
  checklist: InspectionChecklistRecord
  checklistItems: ChecklistItemRecord[]
  defects: DefectItemRecord[]
  media: DefectMediaRecord[]
  waivers: DefectWaiverRecord[]
  signatures: AcceptanceSignatureRecord[]
  retention: RetentionRecord
  warranty: WarrantyRecord
  closeoutPackage: CloseoutPackageRecord
}

let db: AcceptanceMockDb = {
  acceptanceCase: structuredClone(ACCEPTANCE_CASE_FIXTURE),
  checklist: structuredClone(INSPECTION_CHECKLIST_FIXTURE),
  checklistItems: structuredClone(CHECKLIST_ITEMS_FIXTURE),
  defects: structuredClone(DEFECT_ITEMS_FIXTURE),
  media: structuredClone(DEFECT_MEDIA_FIXTURE),
  waivers: structuredClone(DEFECT_WAIVERS_FIXTURE),
  signatures: structuredClone(ACCEPTANCE_SIGNATURES_FIXTURE),
  retention: structuredClone(RETENTION_RECORD_FIXTURE),
  warranty: structuredClone(WARRANTY_RECORD_FIXTURE),
  closeoutPackage: structuredClone(CLOSEOUT_PACKAGE_FIXTURE),
}

export function readDb(): AcceptanceMockDb {
  return structuredClone(db)
}

export function writeDb(mutator: (draft: AcceptanceMockDb) => void): AcceptanceMockDb {
  const draft = structuredClone(db)
  mutator(draft)
  db = draft
  return readDb()
}

export function resetDb() {
  db = {
    acceptanceCase: structuredClone(ACCEPTANCE_CASE_FIXTURE),
    checklist: structuredClone(INSPECTION_CHECKLIST_FIXTURE),
    checklistItems: structuredClone(CHECKLIST_ITEMS_FIXTURE),
    defects: structuredClone(DEFECT_ITEMS_FIXTURE),
    media: structuredClone(DEFECT_MEDIA_FIXTURE),
    waivers: structuredClone(DEFECT_WAIVERS_FIXTURE),
    signatures: structuredClone(ACCEPTANCE_SIGNATURES_FIXTURE),
    retention: structuredClone(RETENTION_RECORD_FIXTURE),
    warranty: structuredClone(WARRANTY_RECORD_FIXTURE),
    closeoutPackage: structuredClone(CLOSEOUT_PACKAGE_FIXTURE),
  }
}
