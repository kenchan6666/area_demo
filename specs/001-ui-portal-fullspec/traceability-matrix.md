# Traceability Matrix

| Requirement | Implementation Tasks | Test Evidence |
|---|---|---|
| FR-012 / FR-015 mobile layout and popup behavior | T061, T062, T065, T067 | T059, T060 |
| FR-013 mobile key workflow usability | T063, T064, T066 | T060 |
| FR-035 zh-HK legal copy enforcement | T010, T068 | T018 |
| FR-041 idle timeout warning and re-auth | T009, T071 | T017, routeGuard unit coverage |
| SC-008 p95 <= 3.0s | T014, T069, T078 | dashboard-load.perf.test.ts |
| SC-009 availability >= 99.5% | T070, T078 | availability-slo.test.ts |
| FR-039 public preview exclusions | T073 | public preview route verification |
| SC-006 risk comprehension within 5 seconds | T074 | RiskRecognition.test.ts |
| FR-011 HK icon integration evidence | T075 | icon-resource-package checklist + screenshots |
| FR-040 design handoff package | T075, T077 | design-handoff package review |

Story-to-validation summary:
- US1: owner dashboard unit, integration, and E2E coverage.
- US2: role visibility contract and portal E2E coverage.
- US3: evidence unit, integration, and E2E coverage.
- US4: mobile layout unit tests and mobile H5 E2E coverage.

Release gate summary:
- Lint, unit, integration, performance, and build validation are executed via T078 (`npm run validate`).
- Cross-cutting checks include public preview exclusions, risk-recognition harness, and HK icon evidence capture.