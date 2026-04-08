# Quickstart - Unified Profile Center (Frontend Mock)

## Goal
Run and validate Unified Profile Center flows in the frontend using contract-driven mock services and role-rich fixtures.

## Prerequisites
- Node.js 20+
- npm installed
- Repository cloned locally

## 1. Install dependencies
Run from Frontend/:

```bash
npm install
```

## 2. Start development server
Run from Frontend/:

```bash
npm run dev
```

Open: http://localhost:5173

## 3. Feature wiring checklist
- Mount profile-center routes in Frontend/src/routes.
- Keep feature code under Frontend/src/features/profile-center.
- Use only mock services in this phase (no live API calls).
- Keep service interfaces aligned with contracts/frontend-mock-contracts.md.

## 4. Manual workflow validation
1. Load profile center for a multi-role fixture account and verify shared + role-extension sections.
2. Edit shared profile data and save successfully with version increment.
3. Open second session simulation and submit stale version update; verify conflict response and merge/reload guidance.
4. Submit a verification case and confirm pending_review plus 72-hour escalationDueAt metadata.
5. Run escalation sweep after simulated timeout and verify case transitions to escalated.
6. Propose trust badge override as compliance_admin and confirm it with a second admin; verify self-confirmation is blocked.
7. Update security and notification preferences; verify mandatory category enforcement.
8. Process account deletion request and confirm soft_deleted state while retained-record access is restricted.
9. Search admin user directory with role/status filters and validate result metadata.
10. Open audit timeline and verify append-only records include actor, reason, and timestamps for high-impact actions.

## 5. Automated validation
Run from Frontend/:

```bash
npm run lint
npm run test:unit
npm run test:integration
npm run test:performance
npm run build
```

Or run full gate:

```bash
npm run validate
```

## 6. Contract consistency checks
- Ensure mock request/response shapes match contracts/frontend-mock-contracts.md.
- Verify 72-hour verification escalation behavior and surfaced status.
- Verify trust override requires two distinct admins.
- Verify deletion flow is soft-delete only and retention metadata remains available to authorized roles.
- Verify optimistic concurrency rejects stale profile updates.
- Verify immutable audit behavior for admin and security actions.

## 7. Exit criteria
- Frontend validation gates pass.
- Core profile, verification, trust, security, admin, and audit flows match spec requirements.
- Mock contracts are ready for adapter swap to real backend APIs without page-level rewrites.

## 8. Implementation Notes
- `/profile-center` now hosts the user workspace mock flow.
- `/verification-center` now hosts verification submission, escalation, and trust visibility review.
- `/admin/profile-center` now hosts the admin directory, trust override, status controls, notes, and audit trail mock flow.
