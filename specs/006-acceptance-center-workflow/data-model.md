# Phase 1 Data Model - Acceptance Center (Frontend + Mock Data)

## 1. AcceptanceCase
- Purpose: Top-level closeout workflow record for a project.
- Fields:
  - acceptanceCaseId (string, required)
  - projectId (string, required)
  - status (enum: not_ready, inspection_in_progress, accepted_with_defects, accepted, rejected, reinspection_required, closed, required)
  - requestedByContractorAt (datetime, optional)
  - ownerDecision (enum: accepted, accepted_with_defects, rejected, optional)
  - decisionAt (datetime, optional)
  - finalSignOffAt (datetime, optional)
  - immutableAfterSignOff (boolean, required)
  - createdAt (datetime, required)
  - updatedAt (datetime, required)
- Validation rules:
  - finalSignOffAt requires ownerDecision.
  - immutableAfterSignOff must be true once finalSignOffAt is set.
- Relationships:
  - one-to-one with InspectionChecklist, RetentionRecord, WarrantyRecord, CloseoutPackage.
  - one-to-many with DefectItem, AcceptanceSignature, AcceptanceEvent.

## 2. InspectionChecklist
- Purpose: Room/trade checklist container for the acceptance case.
- Fields:
  - checklistId (string, required)
  - acceptanceCaseId (string, required)
  - checklistVersion (string, required)
  - completionPercent (number, required)
  - passCount (integer, required)
  - minorDefectCount (integer, required)
  - majorDefectCount (integer, required)
  - notApplicableCount (integer, required)
- Validation rules:
  - completionPercent must be 0-100.
  - summary counts must equal total checklist items.

## 3. ChecklistItem
- Purpose: Atomic inspection checkpoint by room/trade.
- Fields:
  - checklistItemId (string, required)
  - checklistId (string, required)
  - room (string, required)
  - tradeCategory (enum: wall_finish, painting, tiling, waterproofing, electrical_points, plumbing_points, carpentry, cabinetry, fixtures_fittings, cleaning_handover, required)
  - outcome (enum: pass, minor_defect, major_defect, not_applicable, required)
  - note (string, optional)
  - inspectedBy (string, required)
  - inspectedAt (datetime, required)
- Validation rules:
  - one outcome per item only.
  - room + tradeCategory + checklistId should be unique.

## 4. DefectItem
- Purpose: Punch-list defect record created during or after inspection.
- Fields:
  - defectId (string, required)
  - acceptanceCaseId (string, required)
  - linkedChecklistItemId (string, optional)
  - room (string, required)
  - category (string, required)
  - description (string, required)
  - severity (enum: minor, major, required)
  - status (enum: open, in_repair, pending_recheck, closed, required)
  - repairDeadline (date, required)
  - assigneeId (string, required)
  - contractorResponse (string, optional)
  - createdAt (datetime, required)
  - updatedAt (datetime, required)
- Validation rules:
  - major defects cannot be ignored in acceptance decision unless waived explicitly.
  - repairDeadline must be >= createdAt date.
- State transitions:
  - open -> in_repair -> pending_recheck -> closed

## 5. DefectMedia
- Purpose: Evidence attachment for a defect.
- Fields:
  - mediaId (string, required)
  - defectId (string, required)
  - mediaType (enum: photo, video, required)
  - uri (string, required)
  - uploadedBy (string, required)
  - capturedAt (datetime, required)
  - uploadedAt (datetime, required)
- Validation rules:
  - at least one media record is required per defect.
  - capturedAt and uploadedAt cannot be empty.

## 6. DefectWaiver
- Purpose: Explicit waiver for unresolved major defect.
- Fields:
  - waiverId (string, required)
  - defectId (string, required)
  - approverId (string, required)
  - reason (string, required)
  - waivedAt (datetime, required)
- Validation rules:
  - only major defects are waiver-eligible.
  - waiver reason must be non-empty.

## 7. AcceptanceSignature
- Purpose: Sign-off/cosign records for decision confirmation.
- Fields:
  - signatureId (string, required)
  - acceptanceCaseId (string, required)
  - signerRole (enum: owner, contractor, inspector, legal_reviewer, admin_finance, required)
  - signerId (string, required)
  - decisionAlignment (enum: accepted, accepted_with_defects, rejected, override_approval, required)
  - signedAt (datetime, required)
- Validation rules:
  - owner signature required for final sign-off.
  - manual override requires owner + admin_finance signatures as distinct signers.

## 8. RetentionRecord
- Purpose: Payment and retention-release control state.
- Fields:
  - retentionId (string, required)
  - acceptanceCaseId (string, required)
  - finalPaymentAmount (number, required)
  - retentionHeldAmount (number, required)
  - retentionReleasedAmount (number, required)
  - releaseState (enum: blocked, partial_released, fully_released, required)
  - blockedReason (string, optional)
  - overrideRequestedBy (string, optional)
  - overrideRequestedAt (datetime, optional)
  - ownerOverrideApprovedAt (datetime, optional)
  - adminFinanceOverrideApprovedAt (datetime, optional)
- Validation rules:
  - releaseState blocked when acceptance not approved.
  - releaseState blocked when unresolved major defects exist without waiver.
  - override approvals must be present before release when acceptance is not approved.

## 9. WarrantyRecord
- Purpose: Warranty handover metadata and reminder schedule.
- Fields:
  - warrantyId (string, required)
  - acceptanceCaseId (string, required)
  - warrantyStartDate (date, required)
  - warrantyEndDate (date, required)
  - coverageItems (string[], required)
  - claimContactName (string, required)
  - claimContactPhone (string, optional)
  - claimContactEmail (string, optional)
  - reminderLeadDays (integer[], required)
- Validation rules:
  - warrantyEndDate must be later than warrantyStartDate.
  - at least one contact channel (phone or email) must exist.

## 10. CloseoutPackage
- Purpose: Generated evidence package metadata for export.
- Fields:
  - closeoutPackageId (string, required)
  - acceptanceCaseId (string, required)
  - generatedAt (datetime, required)
  - generatedBy (string, required)
  - decisionSnapshot (string, required)
  - checklistSnapshotRef (string, required)
  - defectLedgerRef (string, required)
  - mediaIndexRef (string, required)
  - signatureIndexRef (string, required)
  - exportFormats (enum[]: pdf, project_archive, required)
  - exportStatus (enum: ready, failed, required)
- Validation rules:
  - required artifact references must all be present before exportStatus=ready.

## 11. AcceptanceEvent
- Purpose: Append-only audit timeline for immutable history.
- Fields:
  - eventId (string, required)
  - acceptanceCaseId (string, required)
  - actorId (string, required)
  - eventType (enum: checklist_updated, defect_created, defect_status_changed, defect_waived, acceptance_requested, decision_recorded, signature_added, retention_release_attempted, retention_release_blocked, override_requested, override_approved_owner, override_approved_admin_finance, closeout_generated, warranty_reminder_sent, required)
  - eventDetail (string, required)
  - occurredAt (datetime, required)
- Validation rules:
  - events are append-only and never deleted/updated.
