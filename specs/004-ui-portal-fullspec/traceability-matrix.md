# Traceability Matrix

| Requirement | Implementation Tasks | Test Evidence |
|---|---|---|
| FR-012 / FR-015 mobile layout and popup behavior | T055, T056, T059, T060, T061 | T062T, T063T |
| FR-013 mobile key workflow usability | T057, T058, T060 | T063T |
| FR-035 zh-HK legal copy enforcement | T064 | T018T |
| FR-041 idle timeout warning and re-auth | T067, T069 | routeGuard unit test, manual review capture |
| SC-008 p95 <= 3.0s | T065, T070, T072 | dashboard-load.perf.test.ts |
| SC-009 availability >= 99.5% | T066, T070, T072 | availability-slo.test.ts |
| FR-040 design handoff package | T068, T073 | design-handoff package review |

Story-to-validation summary:
- US1: owner dashboard unit, integration, and E2E coverage.
- US2: role visibility contract and portal E2E coverage.
- US3: evidence unit, integration, and E2E coverage.
- US4: mobile layout unit tests and mobile H5 E2E coverage.