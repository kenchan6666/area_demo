# Quickstart - Frontend Prototype Review (004 UI Portal Fullspec)

## Purpose
Run the frontend prototype locally for stakeholder review of layout, RBAC states, risk semantics, and responsive behavior.

## Prerequisites
- Node.js 20+
- npm 10+
- Repository cloned at project root

## 1. Install and start the prototype
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm install
npm run dev
```

Expected outcome:
- Vite dev server starts successfully.
- Local URL is shown in terminal (typically `http://localhost:5173`).

## 2. Build for production sanity check
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run build
npm run preview
```

Expected outcome:
- Build completes without errors.
- Preview server serves production bundle for UI review.

## 3. Prototype review checklist (manual)
1. Open desktop viewport (>1024) and verify fixed top nav, side nav, content frame, quick tools rail, and footer behavior.
2. Switch to mobile viewport (375x812) and verify single-column layout, tab-based navigation patterns, and popup behavior.
3. Validate role behavior by applying role fixtures (owner, contractor, cs/lawyer, admin):
   - Unauthorized modules hidden.
   - Restricted actions disabled/read-only/forbidden as required.
4. Trigger budget and schedule risk fixtures and verify red/orange/green semantics and warning cues.
5. Open evidence/chat contexts and verify tamper-proof markers and metadata panel behavior.
6. Trigger inactivity simulation and verify timeout behavior at 30 minutes idle.
7. Open `/preview` and verify protected modules are excluded from public preview output.
8. Verify critical risk warning copy is immediately visible and actionable on dashboard surfaces.

## 4. Non-functional validation targets
- Dashboard p95 load on 4G mobile simulation: <= 3.0s.
- Availability objective for release environments: >= 99.5% monthly.
- Evidence/audit retrieval contract covers 7-year retention window.

Instrumentation notes:
- Use the dashboard telemetry markers in `Frontend/src/services/performanceTelemetry.ts` to capture initial owner and contractor shell load.
- Run `npm run test:performance` to validate the current p95 threshold gate and monthly availability baseline before review.
- Capture a DevTools 4G mobile profile trace during `/dashboard?viewport=mobile` for stakeholder evidence.

## 5. Automated validation baseline

Run the baseline quality checks before stakeholder review:

```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run lint
npm run build
```

Run test suites when available in implementation phase:

```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:performance
```

Expected outcome:
- Lint/build pass without blocking issues.
- Critical-path tests pass for role/scope, risk state transitions, evidence integrity display, localization boundaries, and mobile responsiveness.

Story coverage matrix:
| Story | Core routes | Required evidence |
|---|---|---|
| US1 Owner dashboard | `/dashboard`, `/budget`, `/progress` | Unit + integration + owner E2E capture |
| US2 Role-specific portals | `/contractor/dashboard`, `/admin/governance` | Visibility tests + portal screenshots |
| US3 Evidence integrity | `/evidence` | Integrity metadata capture + export flow evidence |
| US4 Mobile H5 | mobile dashboard, budget, progress, contractor | Mobile E2E run + accessibility spot-check |

Cross-cutting validation:
- Public preview guard excludes protected/private modules from preview mode.
- Risk recognition harness confirms critical copy visibility within a 5-second UX threshold.
- HK icon verification evidence captures FPS, Octopus, HKID, and BR icon surfaces.

## 6. Evidence package for review sign-off

Prepare review evidence artifacts:
1. Requirement traceability matrix (FR/SC to implemented module and validation evidence).
2. Performance capture for p95 dashboard load under 4G profile.
3. Idle-timeout behavior capture (30-minute invalidation and re-auth flow).
4. Evidence metadata and export capture (timestamp/hash/admissibility + retention indicator).
5. Design handoff package references (desktop/mobile design outputs, icon resources, RBAC annotations).
6. Public preview exclusion capture for protected routes.
7. HK icon integration screenshot checklist capture.

## 7. Suggested implementation order for prototype completion
1. Layout shell and global design tokens.
2. RBAC route/action visibility matrix.
3. Owner dashboard risk/budget/progress modules.
4. Contractor/admin role surfaces.
5. Evidence integrity interactions and localization boundaries.
6. Performance and timeout instrumentation.
7. Traceability and validation evidence consolidation.

## 8. Final validation shortcut
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run validate
```

Expected outcome:
- Lint, unit, integration, performance, and build checks complete in one pass before final review.
