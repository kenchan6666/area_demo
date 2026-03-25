# UI Surface Contract - 005 Portal Layout Structure

## Contract Scope
Defines externally observable owner-portal behavior for layout composition, project context switching, route-policy outcomes, localization behavior, chatbot fallback, and accessibility conformance.

## 1. Layout Composition Contract

### Required shell regions
- Fixed top navbar: height 64px, white background.
- Persistent sidebar: width 240px on desktop, collapsible drawer below 768px.
- Main content: 12-column desktop grid and single-column mobile fallback.
- Footer: PDPO link, FPS/Octopus indicator, copyright line.

### Required dashboard modules
- Risk banner (top priority region)
- Progress/gantt status card
- Budget status card with lock affordance
- Quick tools row (five entries)
- Contractor info card with BR status
- Floating chatbot entry

## 2. Project Context Contract

### Active project selection
- If owner has >1 project, project switcher is mandatory in nav context.
- The selected project becomes active context for all modules/actions.

### Binding rules
- Risk, progress, budget, contractor, and quick-tool actions must all resolve against active project only.
- Cross-project data mixing in a single render is forbidden.

## 3. Route Access and Visibility Contract

### Visibility
- Personal owner scope hides disallowed navigation surfaces (example: Contractor Credit Management).

### Direct URL behavior
- Hidden/disallowed route direct access returns explicit forbidden page/state.
- Silent dashboard redirection is not allowed for policy-denied direct route access.

## 4. Lock-State Interaction Contract

- Locked cards/surfaces render gray background + lock badge.
- Locked interactions produce no state change.
- Unlocked budget state enables Edit Budget action.

## 5. Localization Contract

- Default locale is zh-HK for first-time/unsigned preference sessions.
- User can override locale via profile/settings.
- Locale override applies across navbar, sidebar, module labels, and footer copy.

## 6. Chatbot Reliability and Fallback Contract

- Monthly availability target: >= 99.0%.
- If chatbot service is degraded/unavailable:
  - keep floating chatbot affordance visible,
  - render it disabled,
  - show outage message,
  - provide fallback link to 客服中心.

## 7. Accessibility Contract

- Dashboard shell and core interactions conform to WCAG 2.1 AA.
- Minimum acceptance behaviors:
  - keyboard-only traversal reaches all key controls,
  - visible focus indicators on interactive elements,
  - contrast-compliant text/icon states for default, warning, critical, locked, and disabled surfaces.

## 8. Validation Outputs

### Required verification artifacts
- Unit/integration tests for route guard outcomes and visibility matrix.
- Responsive checks for desktop/mobile shell invariants.
- Localization checks for default zh-HK and override persistence.
- Outage simulation checks for chatbot disabled state and fallback link.
- Accessibility checks (automated + keyboard traversal evidence) for WCAG 2.1 AA baseline.
