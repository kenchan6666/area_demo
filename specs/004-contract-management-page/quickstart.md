# Quickstart - 004 Contract Management Page (Frontend + Mock Data)

## Purpose
Run and validate the Contract Management page in the Frontend app using mock data contracts, including signing flow, risk checks, reminders, and evidence handling.

## Prerequisites
- Node.js 20+
- npm 10+
- Repository cloned locally

## 1. Install dependencies
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm install
```

## 2. Start local development server
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run dev
```

Expected outcome:
- Application boots without compile errors.
- Route for contract management can be opened from navigation.

## 3. Build validation
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run build
```

Expected outcome:
- TypeScript and production build pass successfully.

## 4. Manual behavior checks (mock data)
1. Open Contract Management page and load a mock case workspace.
2. Verify required contract clauses are enforced before sign action.
3. Set upfront payment >60% and confirm signing requires acknowledgment reason.
4. Sign as owner only and confirm contract remains non-effective.
5. Sign as contractor and confirm contract becomes active.
6. Trigger delay reminder with default threshold (3 days) and with custom threshold.
7. Verify evidence visibility is limited to case-related roles.
8. Verify only uploader or owner can edit/delete evidence.
9. Generate evidence package summary and verify timeline + attachment index.
10. Confirm legal disclaimer text remains visible in contract/legal sections.

## 5. Automated validation commands
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run lint
npm run test:unit
npm run test:integration
npm run test:performance
npm run build
```

Optional E2E:
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run test:e2e
```

## 6. Performance and quality gates
- Initial Contract Management route render target: <= 2.5s in local production preview baseline.
- Contract risk scan response handling target (mock service): UI state settles <= 500ms after trigger.
- Critical workflow coverage:
  - Required-clause sign blocking
  - Dual-signature effectiveness transition
  - Payment risk acknowledgment gate
  - Evidence permission and retention metadata behavior

## 7. Validation shortcut
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run validate
```
