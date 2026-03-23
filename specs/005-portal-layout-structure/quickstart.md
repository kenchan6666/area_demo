# Quickstart - 005 Portal Layout Structure (MVP)

## Purpose
Run and validate the owner portal layout MVP with policy visibility, project switching, localization behavior, chatbot fallback, and accessibility checks.

## Prerequisites
- Node.js 20+
- npm 10+
- Repository available at project root

## 1. Install dependencies
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm install
```

## 2. Run development server
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run dev
```

Expected outcome:
- Vite starts successfully and prints local URL.
- Owner dashboard shell renders with top nav, sidebar, content grid, and footer.

## 3. Build sanity check
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run build
```

Expected outcome:
- TypeScript compile and production bundle build complete with no blocking errors.

## 4. Core MVP behavior checks (manual)
1. Verify desktop shell: 64px fixed top nav, 240px sidebar, 12-grid content layout.
2. Verify mobile shell (<768px): sidebar drawer and single-column content flow.
3. Verify risk/gantt/budget cards render with expected states.
4. Verify locked budget visual semantics (gray + lock badge) and blocked interaction.
5. Verify disallowed deep-link returns forbidden page/state.
6. Verify locale defaults to zh-HK and updates after user override.
7. Verify multi-project switcher updates all module cards/actions to selected project.
8. Verify chatbot outage simulation shows disabled button, outage message, and 客服中心 fallback link.

## 5. Automated validation commands
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run lint
npm run test:unit
npm run test:integration
npm run test:performance
npm run build
```

Optional end-to-end run:
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run test:e2e
```

## 6. Acceptance evidence checklist
- Route/visibility tests prove hidden navigation and forbidden deep-link behavior.
- Localization tests prove zh-HK default and override persistence.
- Project-switch tests prove active project rebinding without cross-project leakage.
- Chatbot reliability fallback tests prove disabled state + support fallback path.
- Accessibility checks (automated + keyboard traversal) show WCAG 2.1 AA baseline.
- Performance checks confirm dashboard load target (<3.0s) remains satisfied.

## 7. Fast validation shortcut
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run validate
```
