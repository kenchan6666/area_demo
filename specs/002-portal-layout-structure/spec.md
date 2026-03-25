# Feature Specification: Web Portal Layout — Full Layout Structure

**Feature Branch**: `002-portal-layout-structure`  
**Created**: 2026-03-19  
**Status**: Draft  
**Input**: User description: "Web Portal Layout - Full Layout Structure with fixed top navbar, left sidebar navigation, 12-grid main content area with risk banner, gantt progress, budget status, quick tool shortcuts, contractor info, chatbot float, and footer. Personal data scope with role-based visibility."

## Clarifications

The following assumptions were made from the wireframe input. No [NEEDS CLARIFICATION] markers were required, as all critical decisions could be resolved from context or industry‑standard Hong Kong renovation platform practices.

### Session 2026-03-19

- Q: How should unauthorized deep-link access to owner-disallowed surfaces behave? → A: Option B (hide navigation entries and return an explicit forbidden page/state for direct route access).
- Q: What should be the portal locale policy? → A: Option B (default zh-HK with user-selectable locale override in profile/settings).
- Q: What chatbot reliability and fallback policy should apply? → A: Option C (>=99.0% monthly availability; if unavailable, show disabled button with outage message and fallback link to 客服中心).
- Q: How should personal-scope owners with multiple projects be handled? → A: Option A (mandatory active-project switcher; all dashboard cards/actions bind to selected project).
- Q: What accessibility standard should this layout meet? → A: Option B (WCAG 2.1 AA for dashboard layout and core interactions).

- **Sidebar navigation scope**: The sidebar reflects the full personal-scope navigation set shown in the wireframe. Items hidden from non-owner roles (e.g., Contractor Credit Management) are assumed to be hidden outright, not merely disabled.
- **Chatbot position**: The chatbot is a floating element (fixed overlay), not embedded in the 12-grid content area. This matches the "(Float)" label in the wireframe.
- **Locked content visual treatment**: Gray background and a 🔒 badge are the mandated locked-state affordance. All other locked controls remain visually present but non-interactive.
- **Data scope — Personal**: The portal renders only the signed-in owner's own project data. No org-level or cross-user views exist within this layout.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Owner Views Project Dashboard at a Glance (Priority: P1)

As a property owner, I need to open the portal and immediately see my project's risk status, progress, and budget in one place so I can decide whether any action is needed today without navigating elsewhere.

**Why this priority**: The dashboard overview is the entry point for every session. Delivering it end-to-end is the minimum demonstrable product. All other stories build on this shell.

**Independent Test**: Load the portal as an authenticated owner, verify the fixed navbar, left sidebar, risk banner, gantt card, budget card, and footer render correctly on desktop. The shell is independently reviewable without any tool or chatbot functionality.

**Acceptance Scenarios**:

1. **Given** an authenticated owner, **When** the portal page loads, **Then** the fixed top navbar (height 64 px, white background) is visible at the top of the viewport without scrolling away.
2. **Given** an authenticated owner, **When** the portal page loads, **Then** the left sidebar (240 px wide, #F7F8FA) shows all personal-scope navigation items: 首页, 我的项目, 面积计算, 预算报价, 进度跟踪, 合同管理, 验收中心, 支付管理, 证据包, 个人中心.
3. **Given** a project with an active risk event, **When** the dashboard loads, **Then** a prominent red banner marked 项目风险预警 appears at the top of the content area.
4. **Given** a project with no active risk event, **When** the dashboard loads, **Then** the risk banner is absent or displays a neutral/green state.
5. **Given** a locked budget state, **When** the budget status card renders, **Then** it shows a gray background and a 🔒 badge, and the edit action is non-interactive.
6. **Given** an unlocked budget, **When** the budget status card renders, **Then** "Edit Budget" is active and visually distinct from the locked state.
7. **Given** an owner with multiple projects, **When** the owner changes the active project in the project switcher, **Then** risk banner, gantt card, budget card, contractor card, and quick-tool actions update to the selected project context.

---

### User Story 2 — Owner Accesses Quick Tools from the Dashboard (Priority: P2)

As a property owner, I need a single-click shortcut bar for the most commonly used tools — floor plan viewer, budget lock, AI acceptance, contract generation, and evidence export — so I can start tasks without navigating deep menu paths.

**Why this priority**: Quick-access shortcuts reduce friction for high-frequency actions. They are displayable without the chatbot or contractor card, making them independently testable.

**Independent Test**: Render the quick-tool shortcut bar inside the 12-grid area. Verify all five entry points are visible, correctly labelled, and trigger the expected navigation or modal flow. No chatbot or contractor components required.

**Acceptance Scenarios**:

1. **Given** an authenticated owner on the dashboard, **When** the quick-tool bar renders, **Then** five shortcuts are visible: 平面图, 预算锁, AI验收, 合同生成, 证据导出.
2. **Given** the budget is currently locked, **When** the owner clicks 预算锁, **Then** the locked state is shown with an explanation and an unlock confirmation workflow is offered.
3. **Given** the owner clicks 证据导出, **When** the action triggers, **Then** the portal initiates an evidence export flow without leaving the dashboard layout.
4. **Given** any shortcut, **When** the owner clicks it, **Then** the action is reachable within one tap/click from the dashboard without a full-page navigation.

---

### User Story 3 — Owner Views Contractor Info and Uses the Chatbot (Priority: P3)

As a property owner, I need to see my assigned contractor's verification status on the dashboard and be able to open the floating chatbot without disrupting my dashboard context so I can get answers without losing my place.

**Why this priority**: Contractor visibility and chatbot support are supplemental to the core dashboard. They require the layout shell (US1) but can be independently reviewed once the shell is stable.

**Independent Test**: Replace the dashboard content area with a stub and verify that the contractor info card renders BR-certification status, and the floating chatbot button opens an overlay panel without altering the scroll position or layout of the underlying page.

**Acceptance Scenarios**:

1. **Given** an assigned contractor with a valid BR certificate, **When** the contractor info card renders, **Then** it shows the contractor's name, BR certification badge, and a link to the contractor profile.
2. **Given** a contractor whose BR certificate is expired or unverified, **When** the contractor info card renders, **Then** a visual warning indicator is shown alongside the contractor details.
3. **Given** the chatbot float button, **When** the owner clicks it, **Then** a chat overlay panel opens over the current dashboard without navigating away or resetting scroll position.
4. **Given** the chat overlay is open, **When** the owner dismisses it, **Then** the dashboard returns to its previous state with no visual disruption.

---

### User Story 4 — Role Visibility Rules Hide Business-Sensitive Controls (Priority: P4)

As a property owner using a personal‑scope session, I need the portal to show only owner-appropriate controls and hide contractor-management features so I never accidentally see or interact with data outside my scope.

**Why this priority**: Role-based hiding is a compliance and UX correctness concern. It can be tested as a state overlay on top of the layout shell without requiring functional integration of each tool.

**Independent Test**: Render the dashboard in owner-personal-scope mode and verify that "Contractor Credit Management" is not present in any part of the sidebar, content area, or quick tools. Also verify "Edit Budget" and "Sign Contract" are enabled and interactive.

**Acceptance Scenarios**:

1. **Given** a personal-scope owner session, **When** the sidebar renders, **Then** "Contractor Credit Management" is not visible anywhere in the navigation.
2. **Given** a personal-scope owner session, **When** budget and contract controls render, **Then** "Edit Budget" and "Sign Contract" are both in an enabled, interactive state.
3. **Given** any content that is locked by system policy, **When** it renders, **Then** it displays a gray background and 🔒 badge, and clicking or tapping it produces no state change.
4. **Given** a user directly opens a hidden/disallowed route URL, **When** route access is evaluated, **Then** the system shows an explicit forbidden page/state instead of silently redirecting to dashboard.
5. **Given** the footer, **When** the page fully loads, **Then** privacy policy (PDPO), FPS/Octopus payment badge, and the copyright line (©Hong Kong Reno Platform) are all present.

---

### Edge Cases

- What happens when the owner has no active project? The quick-tool bar, gantt card, budget card, and contractor card should render in an empty/placeholder state rather than hiding the layout regions entirely.
- What happens when the risk banner data has not resolved yet? A neutral loading skeleton occupies the banner region, preventing layout shift.
- What happens on a viewport narrower than 768 px? The 240 px sidebar collapses into a hamburger-triggered drawer; the 12-grid content collapses to a single column.
- What happens when the chatbot service is unavailable? The float button remains visible but disabled, with an outage message and a fallback link to 客服中心.
- What happens when the owner's HKID avatar image fails to load? A fallback initial letter or generic avatar icon is displayed in the navbar.

---

## Requirements *(mandatory)*

### Functional Requirements

**Layout Structure**

- **FR-001**: The portal MUST render a fixed top navbar at all scroll positions, maintaining a target height of 64 px with a white (#FFFFFF) background.
- **FR-002**: The top navbar MUST contain: a logo/brand mark, primary navigation links (首页, 我的项目, 装修工具, 合同支付, 客服中心), an HKID-linked avatar, and a notification indicator.
- **FR-003**: The portal MUST render a persistent left sidebar with a target width of 240 px and a light background (#F7F8FA) containing the personal-scope navigation items listed in the design (我的项目, 面积计算, 预算报价, 进度跟踪, 合同管理, 验收中心, 支付管理, 证据包, 个人中心).
- **FR-004**: The main content area MUST use a 12-column grid layout that houses all dashboard module cards.
- **FR-005**: The portal MUST render a persistent footer containing: a PDPO privacy policy link, FPS/Octopus payment badge, and copyright notice (©Hong Kong Reno Platform).

**Dashboard Modules**

- **FR-006**: The dashboard MUST include a risk alert banner (项目风险预警) that renders prominently in red when an active project risk event exists, and in a neutral or green state otherwise.
- **FR-007**: The dashboard MUST include a progress gantt card (进度甘特图) that visually distinguishes on-track phases (green) from delayed phases (red).
- **FR-008**: The dashboard MUST include a budget status card (预算状态卡) that reflects locked or editable states, showing a gray background with a 🔒 badge when locked.
- **FR-009**: The dashboard MUST include a quick-tool shortcut bar (核心工具快捷入口) with entry points for: 平面图, 预算锁, AI验收, 合同生成, 证据导出.
- **FR-010**: The dashboard MUST include a contractor info card (承包商信息) showing the assigned contractor's name and BR certification status.
- **FR-011**: The portal MUST include a floating chatbot button that opens a chat overlay panel without triggering a page navigation.

**Role-Based Visibility and Interaction**

- **FR-012**: In a personal‑scope owner session, "Contractor Credit Management" MUST NOT appear in any navigable surface (sidebar, quick tools, content cards).
- **FR-013**: In a personal‑scope owner session, "Edit Budget" and "Sign Contract" controls MUST be rendered in an enabled, interactive state.
- **FR-014**: All content items locked by system policy MUST render with a gray background and a 🔒 badge; interacting with a locked item MUST produce no state change.
- **FR-015**: The portal MUST restrict the content area to displaying only the signed-in owner's own project data (personal data scope — no cross-user or org-level data).
- **FR-018**: If a user deep-links to a route that is hidden/disallowed by role or data-scope policy, the system MUST return an explicit forbidden page/state rather than silently redirecting.

**Responsive Behaviour**

- **FR-016**: On viewport widths below 768 px the sidebar MUST collapse to a drawer accessible via a hamburger control; the content grid MUST collapse to a single column.
- **FR-017**: The fixed navbar MUST remain visible and fully functional at all supported viewport widths.

**Localization**

- **FR-019**: The portal MUST default UI copy to zh-HK for first-time and unsigned preference sessions.
- **FR-020**: The portal MUST allow the signed-in owner to override locale in profile/settings, and apply the selected locale across navbar, sidebar, module labels, and footer copy on next render.

**Reliability and Fallback**

- **FR-021**: The chatbot service integration MUST target monthly availability of at least 99.0% for owner dashboard sessions.
- **FR-022**: When chatbot service health is unavailable/degraded, the floating chatbot button MUST remain visible in a disabled state, include an outage message, and provide a fallback link to 客服中心.

**Project Context**

- **FR-023**: For owners with more than one project, the portal MUST provide a mandatory active-project switcher in the navbar or sidebar.
- **FR-024**: All dashboard modules and actions (risk, gantt, budget, contractor info, quick tools) MUST bind to the currently selected active project only.

**Accessibility**

- **FR-025**: The dashboard layout and core interactions MUST conform to WCAG 2.1 AA, including keyboard navigability, visible focus indicators, and contrast-compliant text/icon states.

### Key Entities

- **Project**: The owner's renovation project. Has a risk state (none / warning / critical), a progress timeline with phases, and a budget with a locked/unlocked flag.
- **RiskEvent**: An active risk incident tied to a project. Drives the red banner state. Has a severity level and a description.
- **BudgetState**: The current budget for a project. Has a locked flag, a total amount, and a variance against the reference quote.
- **Contractor**: The assigned contractor for a project. Has a name and a BR-certification status (valid / expiring / expired).
- **NavigationItem**: A sidebar or navbar entry. Has a label, a route, and a visibility rule tied to the user's role and data scope.
- **LockedItem**: Any content region controlled by system policy. Has a locked flag; renders with gray background and lock badge when locked, normal state otherwise.
- **ActiveProjectContext**: The currently selected project identity in a multi-project owner session. Determines which project's data is rendered and which actions are executed.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An authenticated owner can reach any primary navigation destination (e.g., 进度跟踪, 合同管理) within 2 interactions from the dashboard.
- **SC-002**: The dashboard layout renders all key modules (risk banner, gantt card, budget card, quick tools, contractor card) without visual overlap or missing regions on a 1280 × 800 desktop and a 375 × 812 mobile viewport.
- **SC-003**: The fixed navbar remains visible and usable throughout a full-page scroll in both desktop and mobile viewports.
- **SC-004**: "Contractor Credit Management" is absent from all rendered navigation and content surfaces in 100% of personal-scope owner sessions, as verified by automated visibility checks.
- **SC-005**: "Edit Budget" and "Sign Contract" are in an enabled, interactive state in 100% of unlocked personal-scope owner sessions.
- **SC-006**: All locked items display the gray background and 🔒 badge — verified across budget and tool-state scenarios — and produce no state change when interacted with. (Note: Sign Contract is always in an enabled state for personal-scope owners per FR-013 and is not subject to this locked-state rule.)
- **SC-007**: The floating chatbot overlay opens and closes without altering scroll position or layout of the underlying dashboard, measurable by before/after scroll-position comparison.
- **SC-008**: The sidebar collapses to a drawer on viewports below 768 px, and the content grid renders as a single column, with all module cards still accessible by scroll.
- **SC-009**: Dashboard initial load time (time to interactive for the risk banner, gantt card, and budget card) is under 3 seconds on a standard broadband connection.
- **SC-010**: In route-guard tests, 100% of direct URL attempts to hidden/disallowed owner surfaces resolve to a forbidden page/state (not dashboard redirection).
- **SC-011**: In localization tests, 100% of new owner sessions default to zh-HK, and 100% of user-selected locale overrides persist and are reflected across navbar, sidebar, module labels, and footer after reload.
- **SC-012**: Monthly chatbot availability meets or exceeds 99.0%, and in 100% of simulated outage tests the UI shows a disabled chatbot button with outage message and a working fallback link to 客服中心.
- **SC-013**: In multi-project owner test sessions, 100% of project-switch actions update all dashboard modules and protected actions to the selected active project without cross-project data leakage.
- **SC-014**: Accessibility verification shows WCAG 2.1 AA compliance for dashboard shell and core interactions, with no critical or serious findings in automated checks plus keyboard-only traversal tests.

### Assumptions

- The signed-in user is always an owner with a personal data scope for this feature. Admin, contractor, and lawyer scopes are out of scope for this layout specification.
- The HKID avatar image is served from an existing authenticated profile service; fallback behaviour is in scope but the profile service integration itself is not.
- "Contractor Credit Management" is a distinct navigation item (not a sub-item of an existing group) that must be fully hidden — not merely disabled — in owner sessions.
- FR/FPS payment badge in the footer is a static display element; no payment flow is triggered from the footer.
- Localization defaults to zh-HK, with user override managed through an existing profile/settings preference mechanism.
