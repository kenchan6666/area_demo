# Quickstart - Milestone Payment Control (Frontend Mock)

## Goal
Run and validate the payment workflow feature in the frontend using mock data and contract-driven service adapters.

## Prerequisites
- Node.js 20+
- npm installed
- Repository cloned locally

## 1. Install dependencies
Run from `Frontend/`:

```bash
npm install
```

## 2. Start development server
Run from `Frontend/`:

```bash
npm run dev
```

Open: `http://localhost:5173/payments`

## 3. Mock data integration checklist
- Ensure payment routes are mounted under `Frontend/src/routes`.
- Ensure feature module lives under `Frontend/src/features/payments`.
- Wire mock adapters only (no live API calls) for this phase.
- Keep service interfaces aligned with `contracts/frontend-mock-contracts.md`.

## 4. Manual workflow validation
1. Create or load a milestone schedule (e.g., 40-30-20-10).
2. Trigger contractor release request for a non-accepted stage and verify blocking reason.
3. Approve milestone as homeowner and execute payment via at least one method.
4. Submit duplicate payment action and verify idempotent replay handling.
5. Trigger high-risk condition (e.g., >=60% pre-completion paid ratio) and verify `high` risk level plus reason code display.
6. Execute recurring/installment payment flow on an eligible milestone and verify per-installment statuses.
7. Open dispute on a paid milestone; verify release hold and dispute state transition.
8. Request partial refund; process resolution; verify attempt status and evidence timeline.
9. Export payment evidence pack and confirm export result status.

## 5. Automated validation
Run from `Frontend/`:

```bash
npx vitest run tests/unit/payments
npx vitest run tests/integration/payments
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
- Verify request/response shapes in mock services match `contracts/frontend-mock-contracts.md`.
- Verify required error codes are emitted for blocked release, duplicate payment, and refund violations.
- Verify recurring/installment execution contract shape and sequence status behavior.
- Verify risk level and reason code outputs for low/medium/high conditions.
- Verify timeline and audit entries are append-only in domain state updates.
- Verify retention metadata reflects 7-year policy from transaction completion or dispute closure.

## 7. Exit criteria
- All tests/build checks pass.
- Milestone gating, dispute holds, refund transitions, and evidence export behavior match spec requirements.
- Mock contracts are ready to be swapped with real API adapters without page-level rewrites.
- Validation evidence is captured in `specs/007-milestone-payment-control/checklists/validation-evidence.md`.
