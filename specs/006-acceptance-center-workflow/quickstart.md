# Quickstart - 006 Acceptance Center (Frontend + Mock Data)

## Purpose
Run and validate the Acceptance Center feature in the Frontend app using mock contracts for inspection, defects, acceptance decisions, payment/retention gating, closeout package export, and warranty handover.

## Prerequisites
- Node.js 20+
- npm 10+
- Repository cloned locally

## 1. Install dependencies
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm install
```

## 2. Start development server
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run dev
```

Expected outcome:
- App boots without compile errors.
- Acceptance Center route is reachable from app navigation or direct route.

## 3. Build validation
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run build
```

Expected outcome:
- TypeScript and production build pass.

## 4. Manual behavior checks (mock data)
1. Open Acceptance Dashboard and confirm readiness summary, open defects count, final payment status, and warranty countdown are visible.
2. Enter Inspection page and complete checklist items across multiple rooms/trades.
3. Create a defect without media and confirm the contract returns `media_required` and save is blocked.
4. Create defects with valid media and verify status transitions: open -> in_repair -> pending_recheck -> closed.
5. Attempt final acceptance with unresolved major defect and confirm blocking behavior.
6. Waive a major defect with reason and approver, then confirm acceptance decision proceeds.
7. Attempt final payment release before acceptance and confirm it is blocked.
8. Create manual override request and verify release remains blocked until both owner and admin/finance approvals are recorded.
9. Generate closeout package and verify checklist, defects, media, timestamps, comments, signatures, and decision are included.
10. Export closeout package as both pdf and project_archive formats and verify ready status.
11. Save warranty handover details and confirm reminders appear before expiry.
12. Verify acceptance history entries remain immutable after final sign-off.

## 5. Automated validation commands
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run lint
npm run test:unit
npm run test:integration
npm run test:performance
npm run build
```

Optional e2e:
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run test:e2e
```

## 6. Performance and quality gates
- Acceptance dashboard initial render target: <= 2.5s local baseline.
- Checklist item update and defect status transition settle target: <= 500ms.
- Closeout package generation feedback target: <= 2s.
- Critical workflow coverage:
  - Defect evidence requirement
  - Major defect acceptance gate
  - Two-step manual override approvals
  - Retention/final payment release state transitions
  - Immutable sign-off history
  - Closeout package completeness

## 7. Validation shortcut
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run validate
```
