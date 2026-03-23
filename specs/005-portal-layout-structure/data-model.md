# Phase 1 Data Model - Web Portal Layout Full Structure (MVP)

## 1. OwnerSessionContext
- Purpose: Represents signed-in owner session constraints and preferences.
- Fields:
  - ownerId (string, required)
  - role (enum: owner, fixed)
  - dataScope (enum: personal, fixed)
  - locale (enum: zh-HK, en, zh-CN)
  - activeProjectId (string, required)
- Validation rules:
  - role must be `owner` for this feature scope.
  - dataScope must be `personal`.
  - locale defaults to `zh-HK` when preference is absent.
- Relationships:
  - one-to-many with Project.

## 2. Project
- Purpose: Primary renovation project displayed in dashboard cards and actions.
- Fields:
  - projectId (string, required)
  - ownerId (string, required)
  - name (string, required)
  - status (enum: planning, active, paused, completed)
  - riskState (enum: none, warning, critical)
- Validation rules:
  - `ownerId` must match OwnerSessionContext ownerId.
  - project list rendered in switcher must contain only personal-scope projects.
- Relationships:
  - one-to-one with BudgetState (current view)
  - one-to-many with RiskEvent and ProgressMilestone
  - one-to-one with ContractorProfile (assigned contractor)

## 3. ActiveProjectContext
- Purpose: Selected project identity used by all dashboard modules/actions.
- Fields:
  - ownerId (string, required)
  - selectedProjectId (string, required)
  - updatedAt (datetime, required)
- Validation rules:
  - selectedProjectId must exist in owner's project list.
  - changing selectedProjectId must rebind module data and protected actions.
- State transitions:
  - project_a -> project_b on explicit user switch
  - project_b -> project_a on explicit user switch

## 4. RiskEvent
- Purpose: Controls risk banner content and visual severity.
- Fields:
  - riskId (string, required)
  - projectId (string, required)
  - severity (enum: warning, critical)
  - message (string, required)
  - createdAt (datetime, required)
  - resolvedAt (datetime, optional)
- Validation rules:
  - critical severity maps to red banner style.
  - only unresolved event(s) are eligible for top banner display.
- State transitions:
  - warning -> critical when threshold worsens
  - critical/warning -> resolved when cleared

## 5. ProgressMilestone
- Purpose: Represents timeline state for gantt/status card rendering.
- Fields:
  - milestoneId (string, required)
  - projectId (string, required)
  - label (string, required)
  - plannedDate (date, required)
  - actualDate (date, optional)
  - status (enum: on_track, delayed)
- Validation rules:
  - delayed state must render red indicator.
  - on_track state must render green indicator.

## 6. BudgetState
- Purpose: Tracks editability and lock semantics for budget status card.
- Fields:
  - budgetId (string, required)
  - projectId (string, required)
  - totalAmount (number, required)
  - variancePct (number, required)
  - lockState (enum: unlocked, locked)
  - lockReason (string, optional)
- Validation rules:
  - `lockState=locked` requires gray-card + lock badge rendering.
  - edit actions must be blocked when lockState is locked.
- State transitions:
  - unlocked -> locked on budget lock action
  - locked -> unlocked on permitted unlock action

## 7. QuickToolAction
- Purpose: Defines dashboard shortcut actions and availability.
- Fields:
  - key (enum: floor_plan, budget_lock, ai_acceptance, contract_generate, evidence_export)
  - label (string, required)
  - routeOrAction (string, required)
  - isEnabled (boolean, required)
  - projectBound (boolean, required, default true)
- Validation rules:
  - exactly five tools must be shown in owner dashboard quick tools section.
  - all actions must resolve within active project context.

## 8. ContractorProfile
- Purpose: Displays assigned contractor identity and BR verification state.
- Fields:
  - contractorId (string, required)
  - projectId (string, required)
  - name (string, required)
  - brStatus (enum: valid, expiring, expired, unverified)
  - profileLink (string, required)
- Validation rules:
  - valid status renders BR-certified badge.
  - expired/unverified status renders warning indicator.

## 9. ChatbotServiceStatus
- Purpose: Governs chatbot button interaction and fallback behavior.
- Fields:
  - status (enum: healthy, degraded, unavailable)
  - monthlyAvailabilityPct (number, required)
  - outageMessage (string, optional)
  - fallbackSupportRoute (string, required, default: /support)
- Validation rules:
  - when status is degraded/unavailable, chatbot button must render disabled.
  - fallback link must be present when button is disabled.
- State transitions:
  - healthy -> degraded/unavailable on incident
  - degraded/unavailable -> healthy on recovery

## 10. NavigationItem
- Purpose: Navbar/sidebar entries controlled by scope and policy.
- Fields:
  - navKey (string, required)
  - label (string, required)
  - route (string, required)
  - visibility (enum: visible, hidden)
  - accessOnDirectRoute (enum: allowed, forbidden)
- Validation rules:
  - disallowed items in personal owner scope must be hidden.
  - direct route access for hidden/disallowed targets resolves to forbidden state.

## 11. ForbiddenAccessResult
- Purpose: Represents standardized response for blocked direct route access.
- Fields:
  - reasonCode (enum: role_scope_denied, session_expired, access_denied)
  - title (string, required)
  - detail (string, required)
  - returnRoute (string, required)
- Validation rules:
  - forbidden result must be rendered explicitly, not silently redirected.
