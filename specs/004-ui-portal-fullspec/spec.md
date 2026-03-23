# Feature Specification: UI Design and Web Portal Full Layout (Hong Kong Renovation Platform)

**Feature Branch**: `004-ui-portal-fullspec`  
**Created**: 2026-03-19  
**Status**: Draft  
**Input**: User description: "Full production-ready portal UI specification for Hong Kong renovation workflows with RBAC, risk visualization, localization, tamper-proof evidence, and responsive role-based layouts"

## Clarifications

### Session 2026-03-19

- Q: Which localization policy should govern legal and non-legal UI copy? -> A: zh-HK is mandatory default; en and zh-CN are allowed only for non-legal/supporting UI in configured contexts.
- Q: What is the p95 initial dashboard load target on 4G mobile? -> A: <= 3.0s.
- Q: What monthly uptime SLO should apply to portal availability? -> A: >= 99.5%.
- Q: What idle session timeout should apply before automatic logout? -> A: 30 minutes.
- Q: What retention period should apply to evidence and audit logs? -> A: 7 years.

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

### User Story 1 - Owner Portal Dashboard and Core Tools (Priority: P1)

As a property owner, I need a mobile-first dashboard with clear risk warnings,
budget state, progress state, and quick tools so I can manage renovation work
without hidden risk or unclear status.

**Why this priority**: The owner dashboard is the highest-value workflow and
must provide immediate operational visibility.

**Independent Test**: Open owner portal on desktop and mobile, verify role menu,
risk banner, gantt and budget cards, and quick tools all render with proper
permissions and visual states.

**Acceptance Scenarios**:

1. **Given** an owner with an active project, **When** dashboard opens,
   **Then** top nav, sidebar, breadcrumb, and owner modules render using the
   fixed layout skeleton.
2. **Given** delayed or over-budget status, **When** owner views dashboard,
   **Then** red risk warning and supporting risk cues are shown prominently.
3. **Given** locked budget state, **When** owner opens budget pages,
   **Then** budget rows are read-only with lock indicator and extra work requires
   owner confirmation workflow.

---

### User Story 2 - Contractor and Admin Role-Specific Portals (Priority: P2)

As a contractor or admin-side user, I need role-specific portal layouts and
data-scope controls so I can only view and operate within authorized workflows.

**Why this priority**: Role-correct UI behavior is required for security,
compliance, and operational trust.

**Independent Test**: Log in as contractor and admin personas, verify
navigation, enabled/disabled actions, hidden modules, and scope-limited data
visibility match the role matrix and risk restrictions.

**Acceptance Scenarios**:

1. **Given** a contractor user, **When** portal renders,
   **Then** only assigned project modules and authorized actions are available.
2. **Given** a red-risk contractor, **When** quote/project actions are viewed,
   **Then** restricted actions are hidden and pending actions are grayed out.
3. **Given** an admin user, **When** portal renders,
   **Then** platform monitoring and governance modules are available according
   to platform or regional scope.

---

### User Story 3 - Compliance, Evidence, and Chat Integrity UX (Priority: P3)

As a platform participant, I need tamper-proof evidence indicators,
privacy-protective display, and court-admissibility cues so dispute and legal
workflows are understandable and reliable.

**Why this priority**: Compliance and evidentiary trust are essential for
platform credibility and dispute handling.

**Independent Test**: View evidence-related pages and chat records, verify
tamper-proof labels, metadata popup behavior, masking behavior, and admissibility
banner requirements.

**Acceptance Scenarios**:

1. **Given** contract/progress/chat records, **When** user views records,
   **Then** tamper-proof marker is present and consistent.
2. **Given** tamper-proof marker interaction, **When** user clicks indicator,
   **Then** timestamp and integrity hash metadata are shown.
3. **Given** sensitive identity fields, **When** pages render,
   **Then** values are masked and full value exposure is prevented by default.

---

### User Story 4 - Responsive H5 Mobile Experience (Priority: P4)

As a mobile user, I need all core tools and pages to remain fully usable on H5
layouts so I can complete key tasks on phone without loss of function.

**Why this priority**: Mobile usage is dominant and must be first-class.

**Independent Test**: Validate owner and contractor key journeys on 375x812,
including tab navigation, table behavior, popups, and interaction feedback.

**Acceptance Scenarios**:

1. **Given** mobile viewport, **When** user navigates core pages,
   **Then** single-column layout and tab navigation preserve usability.
2. **Given** budget and gantt pages on mobile, **When** data overflows,
   **Then** horizontal/vertical scrolling behavior preserves legibility.
3. **Given** chatbot access on mobile, **When** user opens chatbot,
   **Then** full-screen interaction mode and voice affordances are available.

---

### Edge Cases

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right edge cases.
-->

- Role changes during an active session must refresh visible modules before next
  privileged interaction.
- Cross-scope direct URL access must always route to unified forbidden state,
  never partially exposing protected fields.
- Threshold-border values (exactly 20% over reference, exactly 3 days delay,
  exactly 7 days delay) must show deterministic warning behavior.
- Network interruptions during photo upload must not produce false acceptance
  status updates.
- Integrity metadata generation failure must block tamper-proof confirmation and
  surface explicit warning state.
- Mobile low-width rendering must preserve minimum readable text and tap-target
  sizes without clipping essential controls.

## Requirements *(mandatory)*

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right functional requirements.
-->

### Functional Requirements

- **FR-001**: Frontend stack MUST use React with TypeScript.
- **FR-002**: UI framework MUST use Ant Design with Hong Kong adaptation.
- **FR-003**: Drawing workflows (floor plan and area calculation) MUST use
  Fabric.js-based interaction patterns.
- **FR-004**: Gantt and budget visualizations MUST use ECharts 5.0-compatible
  chart behavior.
- **FR-005**: Authentication state MUST rely on JWT sessions stored in HttpOnly
  cookie context and UI must not expose token values in script-readable storage.
- **FR-006**: Dashboard layout MUST implement fixed top navigation, fixed left
  sidebar, main content, right quick toolbar, and footer in desktop portal.
- **FR-007**: Layout MUST use 12-column responsive grid with maximum content
  width of 1200px and mobile-first adaptation.
- **FR-008**: Global visual parameters MUST enforce sidebar width 240px,
  top bar height 64px, desktop padding 16px, mobile padding 12px, and
  card radius 8px with light shadow style.
- **FR-009**: Color semantics MUST use fixed palette values for primary, risk,
  warning, safe, text hierarchy, border, and background.
- **FR-010**: Typography MUST follow Hong Kong-oriented hierarchy with minimum
  body size 14px and warning emphasis weight support.
- **FR-011**: Iconography MUST use linear style and include Hong Kong local
  elements for FPS, Octopus, HKID, and BR references.
- **FR-012**: Breakpoint behavior MUST support mobile (<768), tablet
  (768-1024), and desktop (>1024) layout modes with defined navigation changes.
- **FR-013**: Mobile mode MUST preserve 100% usability for area, budget, and
  progress tools.
- **FR-014**: Mobile table behavior MUST support horizontal scrolling and fixed
  headers where required.
- **FR-015**: Popup behavior MUST be full-screen on mobile and centered modal on
  desktop.
- **FR-016**: Basic component styles for button, form, card, and risk tag MUST
  be unified across all role portals.
- **FR-017**: Floor-plan tool MUST support drag interactions, auto-area result,
  and deviation warning at +/-5% thresholds.
- **FR-018**: Gantt progress view MUST encode status with green/orange/red
  semantics and show delay warnings at defined thresholds.
- **FR-019**: Budget table MUST support read-only lock state and over-threshold
  red highlighting for items above 20% reference.
- **FR-020**: AI acceptance workflow MUST support photo upload, defect marking,
  and acceptance status synchronization.
- **FR-021**: Tamper-proof badge MUST appear on contracts, progress evidence,
  and chat records.
- **FR-022**: Chatbot entry MUST provide neutral dialogue style, quick FAQ
  actions, and Cantonese-oriented voice affordance.
- **FR-023**: Role-based UI enforcement MUST support hidden unauthorized modules,
  grayed unauthorized actions, 403 forbidden state, and read-only completion
  mode.
- **FR-024**: Role-to-navigation and data visibility MUST match owner,
  contractor, CS/lawyer, and admin data-scope rules.
- **FR-025**: Red-risk contractor accounts MUST hide new quote/accept actions;
  pending verification accounts MUST render business controls disabled.
- **FR-026**: Owner dashboard MUST include risk banner, gantt status,
  budget status, quick tools, and chatbot floating action.
- **FR-027**: Contractor profile page MUST include credit level, BR verification,
  completion metrics, and risk-highlighted review surfaces.
- **FR-028**: Budget and quotation page MUST include lock indicator,
  over-reference warning, and extra-work approval indicators.
- **FR-029**: Progress check-in page MUST include stage upload controls,
  acceptance state, delay indicator, and admissibility cue.
- **FR-030**: Forbidden page MUST include explicit denial reason,
  return action, and background access-log recording behavior.
- **FR-031**: Interaction patterns MUST include click feedback, submit loading
  and result toast, image upload progress, mobile refresh, and desktop
  continuous list behaviors.
- **FR-032**: Risk interactions MUST include red warning pulse,
  orange confirmation behavior, and green success confirmation behavior.
- **FR-033**: Tamper-proof interaction MUST open timestamp/hash metadata panel
  and disallow edit/delete of protected records.
- **FR-034**: Animation rules MUST remain lightweight and use unified 0.3-second
  timing for warning, loading, and success animations.
- **FR-035**: Localization UI MUST default to zh-HK and MUST keep legal,
  contractual, evidentiary, and risk-warning copy in zh-HK; en and zh-CN MAY
  be enabled only for non-legal/supporting UI in configured contexts.
- **FR-036**: Accessibility rules MUST enforce minimum 14px content text,
  high contrast readability, and minimum 44px tap targets on mobile.
- **FR-037**: PDPO-oriented privacy UI MUST provide fixed policy entry,
  explicit deletion confirmation flow, and default masking for sensitive fields.
- **FR-038**: Evidence views MUST show Small Claims admissibility banner,
  one-click export, PDF preview context, and tamper-proof evidence marker.
- **FR-039**: Public preview pages MUST exclude protected/private modules and
  preserve approved visual style.
- **FR-040**: UI delivery outputs MUST include desktop and mobile Figma files,
  icon/svg resource package, typography and color spec, interaction demo,
  and RBAC UI annotations.
- **FR-041**: Authenticated sessions MUST auto-logout after 30 minutes of user
  inactivity and MUST require re-authentication before protected actions
  resume.
- **FR-042**: Tamper-proof evidence records and security-relevant audit logs
  MUST be retained for 7 years and remain exportable for dispute and compliance
  workflows.

### Key Entities *(include if feature involves data)*

- **PortalLayoutProfile**: Defines structural layout rules (regions, spacing,
  breakpoints, and role-dependent module zones).
- **RoleVisibilityRule**: Defines per-role and per-scope visibility outcomes for
  menus, buttons, pages, and read-only state handling.
- **RiskStateIndicator**: Defines risk threshold state, color semantics,
  animation behavior, and page display targets.
- **ToolStateRecord**: Defines status for floor-plan result, gantt timeline,
  budget lock, acceptance state, and evidence export readiness.
- **EvidenceArtifact**: Defines tamper-proof marker state, timestamp/hash
  metadata, admissibility flag, and mutation restrictions.
- **LocalizationProfile**: Defines language priority, legal wording behavior,
  and localized element mapping for Hong Kong context.

### Assumptions

- Tenant and role-scope information are available at page render time for
  frontend permission decisions.
- Legal wording source and localized copy governance are managed by product and
  compliance owners.
- Secondary language visibility (en, zh-CN) is policy-controlled and limited to
  non-legal/supporting UI contexts; it MUST NOT override mandatory zh-HK legal,
  contractual, evidentiary, or risk-warning copy.
- Public preview surfaces are explicitly classified and separated from protected
  authenticated modules.

## Success Criteria *(mandatory)*

<!--
  ACTION REQUIRED: Define measurable success criteria.
  These must be technology-agnostic and measurable.
-->

### Measurable Outcomes

- **SC-001**: 100% of audited role portals render required global layout
  skeleton and role-specific module sets at desktop baseline resolution.
- **SC-002**: 100% of audited mobile key flows preserve full tool usability,
  minimum text size, and tap-target accessibility thresholds.
- **SC-003**: 100% of role and scope permission checks produce expected hidden,
  disabled, read-only, or forbidden outcomes.
- **SC-004**: 100% of over-budget and delayed scenarios surface correct risk
  warning states using mandated color semantics.
- **SC-005**: 100% of evidence-enabled records show tamper-proof markers and
  timestamp/hash metadata on interaction.
- **SC-006**: At least 95% of validation users correctly identify risk state and
  required next action within 5 seconds on owner dashboard and budget pages.
- **SC-007**: 100% of release candidate pages pass localization and Hong Kong
  local element checks for configured role flows.
- **SC-008**: p95 initial dashboard load time on 4G mobile conditions is <= 3.0
  seconds for authenticated owner and contractor dashboard entry points.
- **SC-009**: Monthly portal availability SLO is >= 99.5% for authenticated
  user-facing dashboard and core workflow pages.
- **SC-010**: 100% of authenticated sessions are invalidated after 30 minutes
  of inactivity and block protected actions until re-authentication completes.
- **SC-011**: 100% of tamper-proof evidence artifacts and security-relevant
  audit records remain retrievable and exportable within the defined 7-year
  retention window.
