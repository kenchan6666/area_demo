# Tasks: 平面图分析 v1.1（003 unified, post-fix 主路径）

**Input**: `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\`  
**Prerequisites**: `plan.md`、`spec.md`、`research.md`、`data-model.md`、`quickstart.md`、`contracts/`  
**Tests**: 宪法 v3.0 要求 pytest 基线；所有后端阶段均需可独立回归。

**Status Rule**: 保留执行追踪。可确认已完成的任务标记为 `[X]`；新任务默认 `[ ]`。若旧实现仅部分符合 post-fix 主路径，标注为 `[ ]` 并在描述中注明“需迁移/重构”。

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup（共享准备）

- [X] T001 对齐 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\spec.md` 与 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\plan.md`，在本任务单锁定 post-fix 主路径与 legacy 边界
- [X] T002 [P] 对照 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\contracts\analyze-v1-1.md` 审计 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\routers\analyze.py` 的字段差异
- [X] T003 [P] 审计 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\features\area-calculation\AreaCalculationPage.tsx` 的请求字段与侧栏渲染依赖

---

## Phase 2: Foundational（阻塞前置）

- [X] T004 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\schemas.py` 固化 `total_area`+`unit` 必填校验，并扩展 `door_closure_meta`、`postfix_polygon_meta`
- [X] T005 [P] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\routers\analyze.py` 对齐响应字段：`analysis_version`、`door_closure_meta`、`postfix_polygon_meta`
- [X] T006 [P] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\types\domain.ts` 更新类型：移除主路径 `closed_wall_mask_meta` 依赖，新增 `postfix_polygon_meta`
- [X] T006a [P] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\routers\analyze.py` 增加 API 兼容迁移：兼容期内同时输出 `postfix_polygon_meta`（主）与 `closed_wall_mask_meta`（legacy 标注）
- [X] T006b [P] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_analyze_contract_backward_compat.py`，验证新旧字段并存时的契约稳定性
- [X] T006c 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\types\domain.ts` 与 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\features\area-calculation\AreaCalculationPage.tsx` 实现“优先新字段、旧字段兜底”读取策略
- [X] T007 [P] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_analyze_v11_validation.py`（缺失/非法 `total_area`、`unit` 必须 4xx）
- [X] T008 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\features\area-calculation\AreaCalculationPage.tsx` 强制同屏必填总面积并阻止空提交
- [X] T009 执行 `poetry run pytest C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_analyze_v11_validation.py -v --tb=short`

**Checkpoint**：必填总面积、响应壳字段、前端请求类型全部就绪。

---

## Phase 3: User Story 1 - 关门后处理（Priority: P1）🎯 MVP

**Goal**: 默认 `close_doors=true` 时执行 `polygon` post-fix 修形；`close_doors=false` 保持 v1.0 对照。  
**Independent Test**: SC-001/SC-002 + legacy 对照通过。

### Tests for User Story 1

- [X] T010 [P] [US1] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_polygon_postfix_doors.py`（门两侧直线化、突出处裁切、缺口补齐）
- [X] T011 [P] [US1] 在同测试文件增加“长窄走廊不误修复”断言
- [X] T012 [P] [US1] 在同测试文件增加 `close_doors=false` 回归断言（legacy 对照）
- [X] T013 [P] [US1] 在同测试文件增加 `door_closure_meta.strategy=polygon_postfix_v1` 与 `postfix_polygon_meta.applied=true`

### Implementation for User Story 1

- [X] T014 [US1] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\services\pipeline\main.py` 增加 `polygon` 后处理门修形主流程（post-fix）
- [X] T015 [US1] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\services\pipeline\utils.py` 新增门候选端点直连与局部尖角裁切工具函数
- [X] T016 [US1] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\routers\analyze.py` 填充 `door_closure_meta` 与 `postfix_polygon_meta`
- [X] T017 [US1] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\services\preprocess.py` 给旧桥接路径加 `legacy` 标记并仅在兼容/回归模式可用
- [X] T018 [US1] 执行 `poetry run pytest C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_polygon_postfix_doors.py -v --tb=short`

---

## Phase 4: User Story 2 - OCR 对齐与彩色区块重建（Priority: P2）

**Goal**: post-fix 后名字、区块、面积一致，不出现映射错位。  
**Independent Test**: post-fix 改几何后，OCR 名字仍落在正确房间。

### Tests for User Story 2

- [ ] T019 [P] [US2] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_postfix_ocr_remap.py`（几何变化后 OCR 重映射）
- [ ] T020 [P] [US2] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_postfix_mask_render.py`（修复后彩色区块重建）
- [ ] T020a [P] [US2] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_postfix_e2e_consistency.py`，同一 `analysis_id` 下校验最终 polygon、OCR 名字映射、彩色区块与面积一致

### Implementation for User Story 2

- [ ] T021 [US2] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\services\pipeline\main.py` 增加 post-fix 后 OCR 重算入口
- [ ] T022 [US2] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\services\ocr_scale.py` 增加基于最终 polygon 的重映射函数
- [ ] T023 [US2] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\routers\analyze.py` 返回 `postfix_polygon_meta.ocr_remap_applied`
- [ ] T024 [US2] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\features\area-calculation\AreaCalculationPage.tsx` 使用最终区块（post-fix 后）渲染彩色块

---

## Phase 5: User Story 3 - 墙长/面积/共享墙一致性（Priority: P3）

**Goal**: 墙长、面积、共享墙与最终 post-fix 几何单源一致。  
**Independent Test**: SC-004/SC-008/SC-009 达标。

### Tests for User Story 3

- [ ] T025 [P] [US3] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_measurements_v11.py`（面积与墙长容差）
- [ ] T026 [P] [US3] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_wall_segments_shared.py`（共享墙 `segment_id` 一致）
- [ ] T027 [P] [US3] 新增 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\test_postfix_geometry_consumption.py`（面积/墙长消费最终几何）

### Implementation for User Story 3

- [ ] T028 [US3] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\services\area_calculator.py` 强制基于 post-fix 后 polygon 计算 `area_real`
- [ ] T029 [US3] 新建 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\services\wall_segments.py` 生成共享墙 `segment_id` 与 `neighbor_*`
- [ ] T030 [US3] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\routers\analyze.py` 组装 `rooms[].measurements.wall_segments`
- [ ] T031 [US3] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\features\area-calculation\SelectedRoomSketch.tsx` 打通墙段长度与邻接标注

---

## Phase 6: Polish & Cross-Cutting

- [ ] T032 [P] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\app\routers\export.py` 实现导出（JSON 或 CSV 至少一种）
- [ ] T033 [P] 在 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend\src\features\area-calculation\AreaCalculationPage.tsx` 增加导出按钮并接线
- [ ] T034 [P] 更新 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\quickstart.md` 的验收步骤与样张说明
- [ ] T035 执行 `poetry run pytest C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Backend\tests\ -v --tb=short`
- [ ] T036 执行 `npm run build`（`C:\Users\陈逸楠\.vscode\action-p\actionpro-p\Frontend`）
- [ ] T037 审核并回填 `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\tasks.md` 的 `[X]/[ ]` 执行状态，确保与当前仓库真实实现一致

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phase 3/4/5 → Phase 6
- US1 依赖 Foundational；US2 依赖 US1 的 post-fix 元数据；US3 依赖 US2 的最终几何语义
- 并行任务：[P] 可并行执行（不同文件、无依赖）

## Task Summary

- 总任务数：41
- US1：9
- US2：7
- US3：7
- 并行标记 [P]：20
