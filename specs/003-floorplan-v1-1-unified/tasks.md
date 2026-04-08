# Tasks: 平面图分析 v1.1（003 unified, post-fix 主路径）

**Input**: `C:\Users\陈逸楠\.vscode\action-p\actionpro-p\specs\003-floorplan-v1-1-unified\`  
**Prerequisites**: `plan.md`、`spec.md`、`research.md`、`data-model.md`、`quickstart.md`、`contracts/`  
**Tests**: 宪法 v3.0 要求 pytest 基线；所有后端阶段均需可独立回归。

**Status Rule**: 保留执行追踪。已完成的任务标记为 `[X]`；新任务默认 `[ ]`。若旧实现仅部分符合 post-fix 主路径，标注为 `[ ]` 并在描述中注明"需迁移/重构"。

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup（共享准备）

- [X] T001 对齐 `spec.md` 与 `plan.md`，在本任务单锁定 post-fix 主路径与 legacy 边界
- [X] T002 [P] 对照 `contracts/analyze-v1-1.md` 审计 `routers/analyze.py` 的字段差异
- [X] T003 [P] 审计 `Frontend/src/features/area-calculation/AreaCalculationPage.tsx` 的请求字段与侧栏渲染依赖

---

## Phase 2: Foundational（阻塞前置）

- [X] T004 在 `Backend/app/schemas.py` 固化 `total_area`+`unit` 必填校验，并扩展 `door_closure_meta`、`postfix_polygon_meta`
- [X] T005 [P] 在 `routers/analyze.py` 对齐响应字段：`analysis_version`、`door_closure_meta`、`postfix_polygon_meta`
- [X] T006 [P] 在 `Frontend/src/types/domain.ts` 更新类型：移除主路径 `closed_wall_mask_meta` 依赖，新增 `postfix_polygon_meta`
- [X] T006a [P] 在 `routers/analyze.py` 增加 API 兼容迁移：兼容期内同时输出 `postfix_polygon_meta`（主）与 `closed_wall_mask_meta`（legacy 标注）
- [X] T006b [P] 新增 `Backend/tests/test_analyze_contract_backward_compat.py`，验证新旧字段并存时的契约稳定性
- [X] T006c 在 `domain.ts` 与 `AreaCalculationPage.tsx` 实现"优先新字段、旧字段兜底"读取策略
- [X] T007 [P] 新增 `Backend/tests/test_analyze_v11_validation.py`（缺失/非法 `total_area`、`unit` 必须 4xx）
- [X] T008 在 `AreaCalculationPage.tsx` 强制同屏必填总面积并阻止空提交
- [X] T009 执行 `poetry run pytest Backend/tests/test_analyze_v11_validation.py -v --tb=short`

**Checkpoint**：必填总面积、响应壳字段、前端请求类型全部就绪。

---

## Phase 3: User Story 1 - 关门后处理（Priority: P1）🎯 MVP

**Goal**: 默认 `close_doors=true` 时执行 `polygon` post-fix 修形；`close_doors=false` 保持 v1.0 对照；桥接/种子双模式可选。  
**Independent Test**: SC-001/SC-002 + legacy 对照通过。

### Tests for User Story 1

- [X] T010 [P] [US1] 新增 `Backend/tests/test_polygon_postfix_doors.py`（门两侧直线化、突出处裁切、缺口补齐）
- [X] T011 [P] [US1] 在同测试文件增加"长窄走廊不误修复"断言
- [X] T012 [P] [US1] 在同测试文件增加 `close_doors=false` 回归断言（legacy 对照）
- [X] T013 [P] [US1] 在同测试文件增加 `door_closure_meta.strategy=polygon_postfix_v1` 与 `postfix_polygon_meta.applied=true`

### Implementation for User Story 1（基础 post-fix）

- [X] T014 [US1] 在 `pipeline/main.py` 增加 `polygon` 后处理门修形主流程（post-fix）
- [X] T015 [US1] 在 `pipeline/utils.py` 新增门候选端点直连与局部尖角裁切工具函数
- [X] T016 [US1] 在 `routers/analyze.py` 填充 `door_closure_meta` 与 `postfix_polygon_meta`
- [X] T017 [US1] 在 `services/preprocess.py` 给旧桥接路径加 `legacy` 标记并仅在兼容/回归模式可用
- [X] T018 [US1] 执行 `poetry run pytest Backend/tests/test_polygon_postfix_doors.py -v --tb=short`

### Implementation for User Story 1（桥接/种子双模式增强，2026-04-02 完成）

- [X] T038 [US1] 在 `pipeline/utils.py` 实现桥接（`bridge`）模式：side band 多边形占比法识别门两侧房间，赋给面积较小侧（卧室优先）
- [X] T039 [US1] 在 `pipeline/utils.py` 实现渐进 buffer（0→6→12→20px→全门框）保证 `door_core` 与赢家 polygon 连通，解决墙厚导致的几何断开
- [X] T040 [US1] 在 `pipeline/utils.py` 实现桥接输家切割：从输家（大开放空间）切除完整门框区域，确保彩色渲染以赢家颜色显示（安全守护：切除 < 70%）
- [X] T041 [US1] 在 `pipeline/domain.py` 实现三级 clip 兜底：① 宽松重试（`min_area_px=1`）→ ② 保留原始多边形（area>500px），防止 LIVING DINING 等大型开放空间被静默丢弃
- [X] T042 [US1] 在 `routers/analyze.py` + `pipeline/main.py` 透传 `door_assignment_mode` 参数（`"seed"` / `"bridge"`）
- [X] T043 [US1] 在 `AreaCalculationPage.tsx` 增加三态关门控件：「关闭关门」/ 「种子关门」（默认）/ 「桥接关门」

---

## Phase 4: OCR 一致性验证（Priority: P2 衍生）

**Goal**: 固化 post-fix 后 OCR 名字正确落在最终房间几何上，防止"旧映射+新几何"混用。  
**注**：T021–T024 所需的代码逻辑在 Phase 3 完成时已隐性实现（`extract_room_names` 在 post-fix 之后调用，`ocr_remap_applied` 字段已返回）；本阶段主要工作为 **补写测试**。

### Tests（已完成 2026-04-02）

- [X] T019 [P] 新增 `Backend/tests/test_postfix_ocr_remap.py`：几何变化后 OCR 名字仍落在正确房间（单测 mock polygon + OCR box）
- [X] T020 [P] 新增 `Backend/tests/test_postfix_mask_render.py`：post-fix 后 `segmentation_mask_base64` 颜色区块与最终 polygon 一致
- [X] T020a [P] 新增 `Backend/tests/test_postfix_e2e_consistency.py`：同一 `analysis_id` 下校验最终 polygon、OCR 名字映射、彩色区块与面积四者一致

### Implementation（已完成，仅标注）

- [X] T021 [US2-ocr] `pipeline/main.py`：post-fix 后调用 `extract_room_names`，OCR 名字基于最终 polygon
- [X] T022 [US2-ocr] `ocr_scale.py`：现有 `run_ocr` + `extract_room_names` 使用最终 polygon 做归属判定
- [X] T023 [US2-ocr] `routers/analyze.py`：返回 `postfix_polygon_meta.ocr_remap_applied`
- [X] T024 [US2-ocr] `AreaCalculationPage.tsx`：前端彩色区块基于 post-fix 后 `segmentation_mask_base64`

---

## Phase 5: 导出最低交付（Priority: P2 快赢）

**Goal**: v1.1 至少实现一种导出（JSON 或 CSV），作为结果页附加动作（FR-P13）。  
**顺序理由**: 导出不依赖矢量边界，可独立交付，提前解锁产品可用性。

- [X] T032 [P] 在 `Backend/app/routers/export.py` 实现导出路由：接受 `analysis_id`，返回 JSON（含 rooms、areas、postfix_polygon_meta）；CSV 同步交付（2026-04-02）
- [X] T033 [P] 在 `AreaCalculationPage.tsx` 增加「↓ JSON」「↓ CSV」双导出按钮，调用 `/api/export/{analysis_id}?fmt=json|csv`，触发浏览器下载（2026-04-02）

---

## Phase 6: User Story 2 - 矢量边界显示与基础编辑（Priority: P2）

**Goal**: 在彩色透明块之上叠加可交互矢量轮廓（折线 + 可选弧段），支持点选高亮、基础边界编辑。  
**顺序理由**: 矢量边界是 Phase 7 墙段长度计算的数据基础——只有先把 polygon 简化为有意义的线段，长度才有实际价值。

### Backend：polygon 简化 → 矢量坐标（已完成 2026-04-02）

- [X] T044 [P] [US2] 在 `pipeline/utils.py` 新增 `simplify_polygon_to_vector`：Douglas-Peucker 简化，自动选择容差，输出 `VectorRegionSchema` 兼容 dict
- [X] T045 [P] [US2] 在 `pipeline/main.py` post-fix 完成后调用 `simplify_polygon_to_vector`，将 `VectorRegionSchema` 注入 `room_kw["vector_region"]`
- [X] T046 [P] [US2] 在 `schemas.py` 新增 `VectorRegionSchema`（type/coordinates/simplification_tolerance）并挂载至 `RoomSchema.vector_region`
- [X] T047 [P] [US2] 新增 `Backend/tests/test_vector_region_output.py`：验证 `simplified_coords` 格式、顶点数 < 原始点数、与原始 polygon 面积误差 < 5%（已在 010-vector-edit-ortho T018 实现，15 tests passed）

### Frontend：矢量渲染 + 选中 + 编辑（已完成 2026-04-02）

- [X] T048 [P] [US2] 在 `AreaCalculationPage.tsx` 新增 SVG 矢量轮廓渲染层（`VectorOverlay` 组件）：切换到「矢量边界」模式后叠加彩色填充 + 描边
- [X] T049 [P] [US2] 在 `domain.ts` 新增 `VectorRegion`、`WallSegment`、`RoomMeasurements`、`AnalyzeUnit` 类型，并扩展 `AnalyzeRoom.vector_region` + `.measurements`
- [X] T050 [US2] 实现点选高亮（selected state）：点击 room 区域矢量轮廓凸起/加粗 + 填充，对应侧栏展开 `RoomWallDetail`
- [X] T051 [US2] 实现边界顶点拖动编辑草稿态（drag handle on control points），含确认/放弃路径（FR-003）（已在 010-vector-edit-ortho T009-T016 实现）

---

## Phase 7: User Story 3a - 墙段长度基础版（Priority: P3，**依赖 Phase 6**）

**Goal**: 基于 Phase 6 产出的 `simplified_coords` 计算各房间墙段真实长度，填充 `rooms[].measurements.wall_segments`（FR-005）。  
**顺序理由**: simplified_coords 是真实意义"墙段"的来源；在此之前计算长度会因原始多边形锯齿噪声而不准确。

### Backend（已完成 2026-04-02，集成至 pipeline/utils.py）

- [X] T052 [P] [US3a] 在 `pipeline/utils.py` 新增 `compute_wall_segments`：从 polygon exterior 提取边段，按 pixel→unit scale 换算真实长度，输出 `WallSegmentSchema` 兼容 list
- [X] T053 [P] [US3a] 在 `pipeline/main.py` 预先计算全部房间墙段（Phase 7 section），注入 `RoomMeasurementsSchema` 至 `room_kw["measurements"]`；`schemas.py` 新增 `WallSegmentSchema`、`RoomMeasurementsSchema`
- [ ] T054 [P] [US3a] 新增 `Backend/tests/test_wall_segment_length_basic.py`：单矩形 room 的墙段数=4，各边长度容差 ≤ 5%（SC-004）

### Frontend（已完成 2026-04-02，集成至 RoomWallDetail 组件）

- [X] T055 [P] [US3a] 在 `AreaCalculationPage.tsx` 选中 room 后，侧栏 `RoomWallDetail` 展示 SVG 示意图 + 各段长度数值标注

---

## Phase 8: User Story 3b - 共享墙识别（Priority: P3，**依赖 Phase 7**）

**Goal**: 对相邻两 room polygon 计算共享边界段，`segment_id` 两侧一致，各附 `neighbor_room_id/name`（FR-005 共享墙规则）。  
**顺序理由**: 共享墙依赖 Phase 7 的 `WallSegment` 基础结构；需在每 room 有段列表后才能做全局邻接分析。

- [X] T056 [P] [US3b] 在 `pipeline/utils.py` 的 `compute_wall_segments` 内嵌邻接检测：对相邻 polygon 做端点 tolerance 匹配，标注 `is_shared=True` + `neighbor_room_id/name`
- [X] T057 [P] [US3b] 共享段 `segment_id` 通过规范化端点排序后 MD5 hash 生成，两侧 ID 一致
- [X] T058 [P] [US3b] `schemas.py` 的 `WallSegmentSchema` 包含 `is_shared`、`neighbor_room_id`、`neighbor_room_name`；pipeline/main.py 注入至响应
- [ ] T059 [P] [US3b] 新增 `Backend/tests/test_wall_segments_shared.py`：两矩形邻接样张，共享段在两侧 `segment_id` 一致、长度一致（SC-009）

---

## Phase 9: User Story 3c - 侧栏示意图 + 长度标注（Priority: P3，**依赖 Phase 7/8**）

**Goal**: 选中房间后，侧栏展示该房间矢量轮廓的局部示意图，并在图上标注各段长度（FR-009；SC-008）。  
**顺序理由**: 依赖 Phase 7 的段列表和 Phase 8 的共享墙标注；需在两者完成后才有完整数据。

- [X] T060 [P] [US3c] `RoomWallDetail` 组件（内联于 `AreaCalculationPage.tsx`）：选中 room 后侧栏下方展示 SVG 矢量轮廓示意图，基于 `vector_region.coordinates`
- [X] T061 [P] [US3c] 在示意图上标注各墙段长度（与 FR-005 `length_unit` 一致）；共享段以橙色虚线 + 标签标识邻接房间
- [X] T062 [US3c] 示意图与主图同源几何（主图编辑草稿后，示意图与数值列表同步更新；FR-007）（确认后写回 result state，RoomWallDetail 自动重渲染）
- [ ] T063 [P] [US3c] 新增 `Backend/tests/test_postfix_geometry_consumption.py`：面积与墙长均消费最终 post-fix 几何，不混用修复前坐标

---

## Phase 10: Final Polish & Cross-Cutting（**依赖 Phase 9 全部完成**）

- [ ] T034 [P] 更新 `specs/003-floorplan-v1-1-unified/quickstart.md` 的验收步骤与样张说明（含桥接/种子双模式、矢量边界、墙段长度、导出）
- [ ] T035 执行 `poetry run pytest Backend/tests/ -v --tb=short`（全量回归）
- [ ] T036 执行 `npm run build`（`Frontend/`）
- [ ] T037 审核并回填本文件 `[X]/[ ]` 执行状态，确保与当前仓库真实实现一致

---

## Dependencies & Execution Order

```
Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5
                                              ↓
                                          Phase 6 (矢量边界)
                                              ↓
                                          Phase 7 (墙段长度基础)
                                              ↓
                                          Phase 8 (共享墙)
                                              ↓
                                          Phase 9 (侧栏示意图)
                                              ↓
                                          Phase 10 (Polish)
```

- **[P] 可并行执行**（同 Phase 内、不同文件、无依赖）
- Phase 5（导出）可与 Phase 4 并行，不阻塞 Phase 6
- Phase 6 是 Phase 7 的硬前置（simplified_coords 必须先存在）
- Phase 7 是 Phase 8 的硬前置（WallSegment 基础结构必须先存在）
- Phase 7 + 8 共同构成 Phase 9 的前置（示意图需要完整段列表 + 共享标注）

## Task Summary

- 总任务数：63
- Phase 3 新增（桥接/种子/保护）：T038–T043（6 项，均已完成）
- Phase 4 OCR 验证：3 项待测 + 4 项已完成
- Phase 5 导出：2 项（快赢）
- Phase 6 矢量边界（US2）：8 项（新增）
- Phase 7 墙段长度（US3a）：4 项（新增，依赖 Phase 6）
- Phase 8 共享墙（US3b）：4 项（新增，依赖 Phase 7）
- Phase 9 侧栏示意图（US3c）：4 项（新增，依赖 Phase 7/8）
- Phase 10 Polish：4 项
- 并行标记 [P]：约 30 项
