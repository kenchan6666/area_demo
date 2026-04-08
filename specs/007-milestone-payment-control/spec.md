# Feature Specification: Milestone Payment Control

**Feature Branch**: `007-milestone-payment-control`  
**Created**: 2026-04-02  
**Status**: Draft  
**Input**: User description: "http://localhost:5173/payments - secure milestone-linked payment system for renovation projects"

## Feature Context

- **Product Stream**: renovation-portal
- **Delivery Mode**: frontend-first-exception
- **Contract Source**: both

## Clarifications

### Session 2026-04-02

- Q: Who can authorize milestone payment release? → A: Homeowner explicit approval required for every release; admin override allowed only with mandatory reason and dual confirmation.
- Q: How long can a payment dispute remain unresolved before escalation? → A: Auto-escalate unresolved disputes after 14 days.
- Q: How long must immutable payment and evidence records be retained? → A: Retain payment and evidence records for 7 years.
- Q: How should duplicate payment submissions be controlled? → A: Enforce idempotency key validation with a 10-minute replay window per milestone and amount.
- Q: How should payment risk indicators be defined for homeowner visibility? → A: Use a three-level risk model (`low`, `medium`, `high`) based on pre-completion paid ratio and unresolved blockers.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Controlled Milestone Releases (Priority: P1)

As a homeowner, I want payments tied to project milestones and acceptance outcomes so I do not overpay before work is completed to an acceptable standard.

**Why this priority**: This is the primary safety mechanism for homeowners and the core trust model of the payment feature.

**Independent Test**: Can be fully tested by creating a payment plan, progressing project stages, and verifying that payment release is blocked until acceptance conditions are met.

**Acceptance Scenarios**:

1. **Given** a project with a configured milestone payment plan, **When** a contractor requests release for a milestone that is not accepted, **Then** the system blocks release and shows approval conditions.
2. **Given** a milestone marked accepted with no blocking defects, **When** release is requested, **Then** the system allows payment to proceed and updates status to pending.
3. **Given** an admin-approved override on an unaccepted stage, **When** release is approved, **Then** payment proceeds and the override reason is recorded in the audit trail.

---

### User Story 2 - Multi-Method Payment Execution (Priority: P2)

As a homeowner, I want to pay through common local methods so I can complete milestone payments using channels I already trust.

**Why this priority**: Payment completion and adoption depend on method flexibility after control rules are in place.

**Independent Test**: Can be tested by attempting payment on a valid milestone using card, FPS/QR, e-wallet, and bank transfer with proof upload, then verifying transaction states and records.

**Acceptance Scenarios**:

1. **Given** a milestone eligible for release, **When** the homeowner selects a supported payment method and confirms payment, **Then** the system records a payment attempt and returns a clear payment status.
2. **Given** bank transfer is selected, **When** the homeowner uploads transfer proof, **Then** the proof is stored with the payment evidence record.
3. **Given** a payment attempt fails or is partial, **When** failure is confirmed, **Then** the system prompts reattempt or manual follow-up actions.

---

### User Story 3 - Refund and Dispute Resolution (Priority: P3)

As a homeowner or contractor, I want structured dispute and refund handling so payment disagreements can be resolved with transparent evidence.

**Why this priority**: Dispute handling is critical for legal defensibility and post-payment trust, but follows successful payment setup and execution.

**Independent Test**: Can be tested by raising a dispute on a paid milestone, attaching evidence from both parties, and processing partial and full refund outcomes with complete logs.

**Acceptance Scenarios**:

1. **Given** a paid milestone with quality issues, **When** a homeowner opens a dispute and requests a partial refund, **Then** the case moves to disputed and captures reason and evidence.
2. **Given** an active dispute case, **When** the contractor submits counter-evidence, **Then** both evidence sets are preserved in the case record.
3. **Given** a resolved dispute decision, **When** a refund is approved, **Then** the system processes full or partial refund and records outcome status.

---

### User Story 4 - Audit and Export for Evidence (Priority: P3)

As a project stakeholder, I want immutable payment logs and evidence export so I can support accounting, contract review, and dispute documentation.

**Why this priority**: Full traceability is essential for compliance and legal support but depends on the prior flow producing records.

**Independent Test**: Can be tested by generating multiple payment events and exporting a payment history/evidence package with complete, ordered records.

**Acceptance Scenarios**:

1. **Given** completed payment activity, **When** a user opens payment history, **Then** each payment record shows amount, currency, timestamp, method, transaction reference, milestone, acceptance state, actor, and notes.
2. **Given** a dispute or accounting need, **When** a user exports payment evidence, **Then** the system provides a complete, immutable evidence pack for the selected project scope.

### Edge Cases

- A milestone amount configuration exceeds the allowed upfront threshold and must be rejected before plan activation.
- A contractor requests release for a milestone that is accepted but has unresolved major defects; final payment remains blocked.
- A payment method is temporarily unavailable after request initiation; payment remains pending or fails with explicit next steps.
- A dispute is opened for a milestone that has a queued release request; release is paused until dispute resolution.
- Duplicate payment attempts are submitted for the same milestone in a short interval; system prevents double charging and logs the duplicate attempt.
- Retention release is requested before retention conditions are met; system blocks release and displays unmet conditions.
- Homeowner approval is delayed after contractor request; payment remains pending and expires into manual follow-up after timeout policy.
- A second admin confirmation is missing for an override request; override remains blocked until dual confirmation is complete.
- Pre-completion paid ratio reaches or exceeds 60% while completion stage is below pre-completion; system must show `high` risk warning.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST support milestone-based payment plans where each milestone is linked to a project stage, expected date, and acceptance status.
- **FR-002**: System MUST provide configurable installment structures, including common patterns such as 40-30-20-10 and 30-30-30-10.
- **FR-003**: System MUST enforce an upfront payment cap of no more than 40% of total project value by default, with configurable threshold controls.
- **FR-004**: System MUST support configurable retention percentages within a bounded range of 5% to 10%.
- **FR-005**: System MUST enforce acceptance-gate eligibility for release by blocking milestone release when the linked stage is not accepted and no authorized override is recorded.
- **FR-006**: System MUST prevent final payment release until acceptance is approved and no major defects remain open.
- **FR-007**: System MUST allow contractors to request payment release when a milestone is ready and notify homeowners for explicit approval.
- **FR-008**: System MUST allow homeowners to view total budget, paid amount, remaining amount, and payment risk indicators before approval.
- **FR-027**: System MUST classify payment risk using `low`/`medium`/`high` levels with these minimum rules: `high` when paid ratio >= 60% before pre-completion, any open dispute exists, or any unresolved major defect exists; `medium` when paid ratio is >= 40% and < 60% before pre-completion and no high-risk blocker exists; otherwise `low`.
- **FR-028**: System MUST display risk indicator reason codes with each risk level, including `high-precompletion-paid-ratio`, `open-dispute-hold`, and `major-defect-block`.
- **FR-009**: System MUST allow homeowners to set or confirm milestone amounts within allowed policy constraints.
- **FR-010**: System MUST support payment methods including card, FPS/QR, supported e-wallets, and bank transfer with proof upload.
- **FR-011**: System MUST support installment or recurring payment execution for eligible payment plans, where eligibility requires all of: plan recurring flag enabled, supported payment method selected, homeowner release approval satisfied, and milestone in release-eligible state.
- **FR-012**: System MUST maintain payment lifecycle states: scheduled, pending, paid, failed, cancelled, refunded, and disputed.
- **FR-013**: System MUST log every payment attempt, including unsuccessful and partial attempts, with outcome and timestamps.
- **FR-014**: System MUST trigger reattempt or manual follow-up prompts for failed or partial payment outcomes.
- **FR-015**: System MUST support dispute case creation for eligible payments with reason capture and evidence attachments from both parties.
- **FR-016**: System MUST block release of disputed milestone payments until dispute resolution is recorded.
- **FR-017**: System MUST support full and partial refund requests, decisions, and outcomes with reason and evidence tracking.
- **FR-018**: System MUST maintain an immutable audit log for payment, override, dispute, and refund actions including actor identity and origin metadata.
- **FR-019**: System MUST record payment evidence for each payment including amount, currency, timestamp, method, transaction reference, related milestone, acceptance status, actor, and notes.
- **FR-020**: System MUST provide exportable payment history and evidence packs suitable for dispute handling and accounting review.
- **FR-021**: System MUST display legal and safety reminders before high-risk payment actions, including final payment and high pre-completion payment ratios.
- **FR-022**: System MUST require explicit homeowner approval as a separate workflow step before payment execution for every milestone release, including non-final milestones.
- **FR-023**: System MUST require admin overrides to include mandatory rationale and dual-admin confirmation before release is executed.
- **FR-024**: System MUST auto-escalate unresolved dispute cases after 14 calendar days and notify relevant stakeholders.
- **FR-025**: System MUST retain payment, audit, dispute, and evidence records for 7 years from transaction completion or dispute closure, whichever is later.
- **FR-026**: System MUST enforce idempotency controls on payment submissions using a request key scoped to project, milestone, and amount with a 10-minute replay window.

### Key Entities *(include if feature involves data)*

- **ProjectPaymentPlan**: Defines the project-level installment structure, total value, threshold settings, retention settings, and plan status.
- **PaymentMilestone**: Represents a scheduled payment segment linked to project stage, expected date, percentage/amount, acceptance state, and release eligibility.
- **PaymentAttempt**: Captures each attempt to collect or transfer payment, including method, requested amount, status, and timestamps.
- **PaymentGatewayTransaction**: Stores external transaction references, processing outcomes, reconciliation details, and settlement status.
- **PaymentEvidence**: Stores proof and metadata such as transfer receipts, actor identity, IP/source, notes, and associated milestones.
- **RefundRequest**: Records refund type (full/partial), reason, requested amount, evidence, decision status, and processing outcome.
- **DisputeCase**: Represents a payment conflict record including parties, claims, evidence submissions, mediation actions, and final resolution.

## Assumptions

- Payment plans are configured per project contract and may be adjusted only before affected milestones are paid.
- Acceptance outcomes and defect severity statuses are available from the project acceptance workflow.
- Authorized override capability is restricted to designated administrative roles with mandatory rationale.
- Authorized override completion requires two distinct admin confirmations.
- Supported local payment options are presented based on user eligibility and project context.
- Exported evidence packs are intended to support operations and disputes but do not replace formal legal advice.

## Dependencies

- Project stage tracking and acceptance workflow data must be available and current.
- Defect tracking must provide major/minor defect state needed for final and retention release checks.
- Identity and role controls must be available to enforce owner, contractor, and admin permissions.
- Notification channels must be available for release requests, approvals, failures, and dispute updates.
- Time-based workflow scheduling must be available for dispute escalation and payment follow-up timers.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of milestone payment releases are blocked when linked acceptance conditions are unmet, unless an authorized override is present.
- **SC-002**: At least 95% of eligible milestone payment requests receive a clear status outcome (pending, paid, failed, or approval needed) within 60 seconds of submission.
- **SC-003**: 100% of payment attempts, including failures and partial outcomes, are present in project payment history with complete audit metadata.
- **SC-004**: 100% of disputed payments remain unreleased until a dispute resolution outcome is recorded.
- **SC-005**: At least 90% of users can complete milestone approval-to-payment flow on first attempt without support intervention.
- **SC-006**: 100% of completed refunds (full or partial) include linked reason, evidence, and decision records in exportable history.
- **SC-007**: 100% of successful milestone releases have explicit homeowner approval records, or a valid dual-confirmed admin override record.
- **SC-008**: 100% of unresolved disputes are escalated automatically within 14 days of dispute creation.
- **SC-009**: 100% of release-approval views show a computed payment risk level and at least one machine-readable reason code when risk is `medium` or `high`.
