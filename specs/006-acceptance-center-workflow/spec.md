# Feature Specification: Acceptance Center

**Feature Branch**: `006-acceptance-center-workflow`  
**Created**: 2026-04-02  
**Status**: Draft  
**Input**: User description: "Acceptance Center\nPurpose\nProvide a structured final-stage workflow for owners, contractors, and optional inspectors to review completed work, record defects, approve acceptance, and manage closeout evidence.\n\nCore goals\nMake final inspection simple and standardized.\n\nPrevent premature final payment before acceptance.\n\nRecord defects, punch-list items, and repair deadlines.\n\nPreserve evidence for disputes, warranty claims, and retention release.\n\nMain features\n1. Acceptance checklist\nRoom-by-room and trade-by-trade checklist.\n\nStandard items for:\n\nwall finish,\n\npainting,\n\ntiling,\n\nwaterproofing,\n\nelectrical points,\n\nplumbing points,\n\ncarpentry,\n\ncabinetry,\n\nfixtures and fittings,\n\ncleaning and site handover.\n\nEach item supports:\n\npass,\n\nminor defect,\n\nmajor defect,\n\nnot applicable.\n\n2. Punch list / defect log\nAllow users to create defect items during inspection.\n\nEach defect should include:\n\nroom,\n\ncategory,\n\ndescription,\n\nseverity,\n\nphoto/video,\n\ndeadline for repair,\n\nassignee.\n\nSupport status tracking:\n\nopen,\n\nin repair,\n\npending recheck,\n\nclosed.\n\n3. Final acceptance workflow\nContractor requests acceptance after work completion.\n\nOwner reviews checklist and defect log.\n\nOptional inspector or legal reviewer can co-sign.\n\nAcceptance can be:\n\naccepted,\n\naccepted with defects,\n\nrejected pending repair.\n\n4. Retention and payment release\nLink acceptance outcome to final payment and retention release.\n\nPrevent release if major defects remain unresolved.\n\nSupport partial release if contract permits retention holdback.\n\n5. Evidence pack\nGenerate a closeout package containing:\n\nfinal checklist,\n\ndefect list,\n\nphotos/videos,\n\ndates/timestamps,\n\ncomments,\n\nacceptance decision,\n\nsignatures.\n\nExport as PDF and project archive.\n\n6. Warranty handover\nStore warranty period, coverage items, and claim contact details.\n\nRemind users before warranty expiry.\n\nLink later warranty claims back to acceptance records.\n\nSuggested UI pages\nAcceptance dashboard\nProject status.\n\nAcceptance readiness.\n\nOpen defects count.\n\nFinal payment status.\n\nWarranty countdown.\n\nInspection page\nRoom-based checklist.\n\nMedia upload.\n\nNotes and defect creation.\n\nPass/fail summary.\n\nDefect detail page\nDefect description.\n\nPhotos/videos.\n\nOwner comment.\n\nContractor response.\n\nRepair deadline and status.\n\nAcceptance summary page\nFinal decision.\n\nSignature records.\n\nRetention release state.\n\nExport evidence pack button.\n\nAcceptance states\nUse these as standardized status values:\n\nnot_ready\n\ninspection_in_progress\n\naccepted_with_defects\n\naccepted\n\nrejected\n\nreinspection_required\n\nclosed\n\nData entities\nRecommended entities for the module:\n\nacceptance_case\n\ninspection_checklist\n\nchecklist_item\n\ndefect_item\n\ndefect_media\n\nacceptance_signature\n\nretention_record\n\nwarranty_record\n\ncloseout_package\n\nBusiness rules\nFinal payment cannot be released before acceptance approval unless manually overridden.\n\nMajor defects must be closed or explicitly waived before final acceptance.\n\nEvery defect must have a timestamp and media evidence.\n\nAcceptance history must be immutable after final sign-off.\n\nContractor responses to defects must be logged.\n\nLegal / reminder layer\nAdd reminder prompts such as:\n\n“Do not sign final acceptance until major defects are resolved.”\n\n“Keep photos, videos, and signed checklist for warranty and dispute purposes.”\n\n“Retain final payment if the contract includes retention until defect rectification.”\n\n“If electrical work is involved, keep relevant compliance documents and certificates.”"

## Feature Context

- **Product Stream**: renovation-portal
- **Delivery Mode**: shared
- **Contract Source**: both

## Clarifications

### Session 2026-04-02

- Q: What approval policy governs manual final-payment override before acceptance? → A: Two-step approval required: owner and admin/finance approver.

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.
  
  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### User Story 1 - Complete Final Inspection (Priority: P1)

As an owner, I can run a room-by-room and trade-by-trade final inspection checklist, mark each item outcome, and log defects with evidence so I can decide whether work is acceptable.

**Why this priority**: This is the core operational workflow that determines project completion quality and unlocks all downstream acceptance and payment decisions.

**Independent Test**: Can be fully tested by creating an acceptance case, completing checklist items across rooms/trades, adding defects with required fields and media, and verifying inspection summary totals.

**Acceptance Scenarios**:

1. **Given** a project is ready for inspection, **When** an owner completes checklist items per room and trade, **Then** each item is recorded as pass, minor defect, major defect, or not applicable.
2. **Given** an owner identifies a defect during inspection, **When** they create a defect item, **Then** the system stores room, category, description, severity, media evidence, repair deadline, assignee, and timestamp.
3. **Given** defects are logged, **When** participants update repair progress, **Then** each defect transitions through open, in repair, pending recheck, and closed states with history preserved.

---

### User Story 2 - Decide Acceptance and Release Payment (Priority: P2)

As an owner, I can review inspection outcomes and defect status, then issue a final acceptance decision that governs final payment and retention release.

**Why this priority**: Preventing premature payment and retention release is a critical financial control and directly tied to contractual risk.

**Independent Test**: Can be fully tested by running decision paths for accepted, accepted with defects, and rejected outcomes and verifying payment/retention gating behavior in each path.

**Acceptance Scenarios**:

1. **Given** unresolved major defects exist, **When** final acceptance is attempted, **Then** acceptance is blocked unless each major defect is closed or explicitly waived.
2. **Given** acceptance is not approved, **When** final payment release is attempted, **Then** release is prevented unless an authorized manual override is recorded.
3. **Given** a contract allows retention holdback, **When** acceptance is approved with eligible conditions, **Then** partial retention release is allowed while remaining holdback stays locked.

---

### User Story 3 - Preserve Closeout Evidence and Warranty Handover (Priority: P3)

As an owner or contractor, I can generate a complete closeout evidence pack and record warranty handover details so future disputes, claims, and retention release checks are traceable.

**Why this priority**: This protects all parties after handover and supports dispute resolution and warranty operations, but depends on inspection and acceptance data from higher-priority stories.

**Independent Test**: Can be fully tested by generating an evidence pack from a completed acceptance case, confirming all required artifacts are included, and verifying warranty reminders trigger before expiry.

**Acceptance Scenarios**:

1. **Given** acceptance records and defect evidence exist, **When** a closeout package is generated, **Then** it includes checklist outcomes, defect list, media references, timestamps, comments, signatures, and acceptance decision.
2. **Given** warranty details are recorded, **When** the warranty period approaches expiry, **Then** reminder notifications are sent to designated stakeholders before expiry.
3. **Given** a warranty claim is filed later, **When** users view claim context, **Then** the claim links back to the original acceptance and defect records.

---

### Edge Cases

- Checklist items are incomplete but contractor requests acceptance.
- A defect is created without media, and save must be blocked until evidence is attached.
- The same defect is disputed by owner and contractor; both comments and status changes must remain visible in history.
- A major defect is waived by authorized decision; waiver reason and approver identity must be recorded.
- Acceptance is approved, then a post-sign-off edit is attempted; immutable fields must reject edits and require a new addendum flow.
- Media uploads are corrupted or inaccessible; defect record must remain but evidence gap must be flagged for re-upload.
- Reinspection is required after rejection; prior inspection records remain preserved and a new inspection cycle is created.
- Warranty period or coverage terms are missing during closeout; handover cannot be finalized until required warranty details are completed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide a standardized inspection checklist that can be completed room-by-room and trade-by-trade.
- **FR-002**: System MUST include standard checklist coverage for wall finish, painting, tiling, waterproofing, electrical points, plumbing points, carpentry, cabinetry, fixtures/fittings, and cleaning/site handover.
- **FR-003**: Each checklist item MUST support exactly one outcome value: pass, minor defect, major defect, or not applicable.
- **FR-004**: Users MUST be able to create defect items directly during inspection.
- **FR-005**: Each defect item MUST capture room, category, description, severity, repair deadline, assignee, timestamp, and at least one media evidence item.
- **FR-006**: System MUST track defect lifecycle statuses as open, in repair, pending recheck, and closed.
- **FR-007**: Contractor users MUST be able to submit and log responses to each defect item.
- **FR-008**: Contractor users MUST be able to request final acceptance after declaring work complete.
- **FR-009**: Owner users MUST be able to issue one of three acceptance decisions: accepted, accepted with defects, or rejected pending repair.
- **FR-010**: Optional inspector or legal reviewer participants MUST be able to co-sign the acceptance decision when invited.
- **FR-011**: System MUST enforce standardized acceptance case states: not_ready, inspection_in_progress, accepted_with_defects, accepted, rejected, reinspection_required, and closed.
- **FR-012**: Final payment release MUST be blocked until acceptance approval, unless a manual override is approved by two distinct approvers (owner and admin/finance) and recorded with reason, requestor, and approval timestamps.
- **FR-013**: System MUST block final acceptance when unresolved major defects exist, unless those defects are explicitly waived with recorded justification and approver.
- **FR-014**: System MUST support partial retention release when contract terms allow holdback while retaining unreleased amounts until release conditions are met.
- **FR-015**: System MUST generate a closeout evidence pack that includes final checklist results, defect list, media references, timestamps, comments, acceptance decision, and signatures.
- **FR-016**: System MUST allow closeout evidence export as a human-readable report and a complete project archive.
- **FR-017**: Acceptance history and sign-off records MUST become immutable after final sign-off, while still allowing read access.
- **FR-018**: System MUST store warranty handover details including warranty period, covered items, and claim contact information.
- **FR-019**: System MUST send warranty reminder notifications before warranty expiry to designated stakeholders.
- **FR-020**: Warranty claims created after handover MUST reference the originating acceptance case and related defect history.
- **FR-021**: System MUST display contextual legal/risk reminders during acceptance and sign-off steps, including guidance on major defects, evidence retention, retention holdback, and compliance certificates for electrical work.

### Assumptions

- Projects have defined participants with role-based permissions for owner, contractor, and optional reviewer roles.
- Contracts may include retention holdback terms and may allow partial release.
- Media evidence can include both photos and videos and is captured at defect level.
- Manual payment override requires contractor request plus two distinct approvals (owner and admin/finance).
- Reminder notifications are delivered through the project’s existing notification channels.

### Key Entities *(include if feature involves data)*

- **Acceptance Case**: Final-stage project closeout record containing status, readiness, requested-by, acceptance decision, decision date, and links to checklist, defects, signatures, payment, retention, and warranty data.
- **Inspection Checklist**: Structured checklist instance for an acceptance case, organized by room and trade category with completion progress and summary counts.
- **Checklist Item**: Atomic inspection checkpoint with category, room/trade context, outcome value, notes, inspector attribution, and timestamp.
- **Defect Item**: Punch-list record with room, category, description, severity, deadline, assignee, lifecycle status, contractor response log, and resolution metadata.
- **Defect Media**: Evidence attachment linked to a defect item with media type, capture timestamp, and uploader attribution.
- **Acceptance Signature**: Sign-off record capturing signer role, signer identity, decision alignment, timestamp, and non-editable consent record.
- **Retention Record**: Financial control record describing retention amount, holdback terms, release eligibility, released amount, and remaining locked amount.
- **Warranty Record**: Handover warranty details including coverage scope, start/end dates, contact details, and reminder schedule.
- **Closeout Package**: Generated evidence bundle metadata capturing generation date, included artifacts, export formats, and integrity status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 90% of final inspections for standard residential projects are completed within 60 minutes from checklist start to inspection submission.
- **SC-002**: 100% of defect records include required metadata and at least one evidence attachment at creation time.
- **SC-003**: 0 final payment releases occur before acceptance approval unless an authorized override is recorded.
- **SC-004**: 100% of acceptance decisions with unresolved major defects are either blocked or include an explicit recorded waiver.
- **SC-005**: 95% of closeout packages are generated successfully on first attempt within 2 minutes.
- **SC-006**: 90% of stakeholders report that acceptance status and remaining actions are clear without external clarification.
- **SC-007**: 95% of warranty claims can be traced to original acceptance and defect records within 3 minutes by support or project teams.
