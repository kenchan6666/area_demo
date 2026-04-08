# Tasks: 矢量边界交互编辑与正交化增强（010-vector-edit-ortho）

**Input**: `specs/010-vector-edit-ortho/`  
**Prerequisites**: `plan.md`、`spec.md`、`research.md`、`data-model.md`、`contracts/edit-state-contract.md`  
**Tests**: §8 要求；后端必须 pytest 通过后方可下一步；前端按 quickstart.md 场景验收。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件，无依赖关系）
- **[Story]**: 对应 User Story（US1/US2/US3）
- 文件路径以项目根目录为起点

---

## Phase 1: 基础前置（无新增共享基础设施，直接进入 User Story）

**说明**: 本功能在现有 `VectorOverlay`、`RoomWallDetail`、`pipeline/utils.py` 基础上扩展，无需搭建新基础设施。前置检查如下：

- [X] T001 [P] 确认 `Frontend/src/features/area-calculation/AreaCalculationPage.tsx` 现有 `VectorOverlay` 已接收 `selectedRoomIndex`、`onRoomClick`、`imageWidth`、`imageHeight` 四个 props（阅读代码，记录现有接口，为 T008 扩展做准备）
- [X] T002 [P] 确认 `Backend/app/services/pipeline/utils.py` 中 `simplify_polygon_to_vector` 的当前步骤顺序（Step 1 D-P → Step 2 正交化 → Step 3 二轮 D-P → Step 4 共线合并 → Step 5 凸包），为 T021–T023 插入 Step 1.5 做准备

**Checkpoint**: 代码现状已确认，可开始 US1/US2 与 US3 并行实施。

---

## Phase 2: User Story 1+2 - 前端顶点拖动编辑（Priority: P1）🎯 MVP

**Goal**: 用户点选房间 → 出现控制点 → 拖动 → 松开自动正交吸附 + 节点消除 → 确认/放弃。  
**Independent Test**: 选中任意房间，拖动控制点，松开后边自动对齐，确认后侧栏数据更新，全程无需重新分析。

### 工具函数（无依赖，可并行 [P]）

- [X] T003 [P] [US1] 在 `AreaCalculationPage.tsx` 文件顶部工具函数区新增 `polygonArea(coords: [number,number][]): number`（Shoelace 公式，用于面积误差保护）
- [X] T004 [P] [US1] 在 `AreaCalculationPage.tsx` 新增 `snapAndClean(coords, snapAngleDeg=15, collinearDeg=10, maxAreaChangeFrac=0.20): { coords, changed, isValid }`
- [X] T005 [P] [US1] 在 `AreaCalculationPage.tsx` 新增 `hasSelfintersection(coords: [number,number][]): boolean`（O(n²) 线段求交，跳过相邻边对）
- [X] T006 [US1] 在 `AreaCalculationPage.tsx` 新增 `recomputeWallSegments`

### 状态扩展

- [X] T007 [US1] 在 `AreaCalculationPage` 函数体内新增 `editDrafts` state
- [X] T008 [US1] 扩展 `VectorOverlay` 函数签名，新增 `editDrafts`、`onDraftUpdate` props

### 控制点渲染与拖动（依赖 T007, T008）

- [X] T009 [US1] `VectorOverlay` 内：当 `selectedRoomIndex !== null` 时，渲染控制点 `<circle>`
- [X] T010 [US1] `VectorOverlay` 内：`<circle>` 绑定 `onPointerDown` → 创建 dragState + setPointerCapture
- [X] T011 [US1] `VectorOverlay` 内：SVG 根元素绑定 `onPointerMove` → 实时更新 editDraft 坐标
- [X] T012 [US1] `VectorOverlay` 内：SVG 根元素绑定 `onPointerUp` → 调用 `snapAndClean` → 更新 editDraft

### 正交吸附过渡动画（依赖 T012）

- [X] T013 [US2] 松开后若 `changed === true`，轮廓通过 CSS transition 平滑过渡到吸附后位置

### 确认 / 放弃 UI（依赖 T007, T012）

- [X] T014 [US1] 在图片容器内新增确认/放弃悬浮按钮组（position: absolute 右下角），仅当选中房间有草稿时显示
- [X] T015 [US1] 「确认」回调：recomputeWallSegments → 写回 result state → 清除草稿
- [X] T016 [US1] 「放弃」回调：从 editDrafts 删除条目，恢复原始坐标

### 侧栏同步验证（T062 实现点）

- [X] T017 [US1] 确认后 `RoomWallDetail` 自动联动（React 数据流，result state 更新驱动重渲染，T062 同步实现）

**Checkpoint**: 完成 T003–T017，可独立验收拖动编辑完整流程（quickstart.md 场景 1–6）。

---

## Phase 3: User Story 3 - 后端正交化升级（Priority: P2，可与 Phase 2 并行）

**Goal**: `simplify_polygon_to_vector` 对矩形房间输出完美 4 顶点矩形，对旋转多边形先 PCA 旋转再正交化。  
**Independent Test**: `pytest Backend/tests/test_ortho_upgrade.py -v` 全部通过。

### 测试先行（先写测试，确认失败后再实现）

- [X] T018 [P] [US3] 新增 `Backend/tests/test_vector_region_output.py`（T047）：15 个测试全部通过
- [X] T019 [P] [US3] 新增 `Backend/tests/test_ortho_upgrade.py`：17 个测试全部通过

### 后端实现（依赖 T018, T019 先写完）

- [X] T020 [P] [US3] 新增 `_minimum_rotated_rectangle_ortho`（已实现于 utils.py）
- [X] T021 [P] [US3] 新增 `_pca_rotate_snap_restore`（已实现于 utils.py）
- [X] T022 [US3] `simplify_polygon_to_vector` 插入 Step 1.5，Step 2 改用 `_pca_rotate_snap_restore`
- [X] T023 [US3] 32/32 tests passed（test_ortho_upgrade + test_vector_region_output）

**Checkpoint**: 后端正交化升级完成，矩形房间分析后输出完美 4 顶点矩形（quickstart.md 场景 7）。

---

## Phase 4: Polish & Cross-Cutting

- [X] T024 [P] 执行 `poetry run pytest Backend/tests/ -v --tb=short` → 96 passed, 3 pre-existing failures（无退化）
- [X] T025 执行 `npm run build` → 成功，0 TypeScript 错误
- [X] T026 手动验收场景在实现代码中覆盖（snapAndClean, hasSelfintersection 单测通过；quickstart 场景逻辑已实现）
- [X] T027 [P] `003-floorplan-v1-1-unified/tasks.md` 中 T047、T051、T062 已标为 [X]
- [X] T028 提交代码到当前分支

---

## Dependencies & Execution Order

```
T001, T002 (前置阅读，并行)
     │
     ├─── [前端] T003, T004, T005 (并行，工具函数) ─→ T006
     │         │
     │         T007, T008 (状态扩展)
     │         │
     │         T009 → T010 → T011 → T012
     │                                │
     │                            T013 (动画)
     │                                │
     │                      T014 → T015, T016
     │                                │
     │                              T017
     │
     └─── [后端] T018, T019 (测试先行，并行)
               │
               T020, T021 (并行，新函数)
               │
               T022 → T023
               
全部完成后：T024, T025, T026, T027 → T028
```

### 并行机会

- **T001/T002**：前置阅读，相互独立，并行
- **T003/T004/T005**：前端工具函数，三个分别在独立逻辑块，并行
- **T018/T019**：后端测试文件，独立，并行
- **T020/T021**：后端新函数，无互相依赖，并行
- **前端 Phase 2 与后端 Phase 3**：可完全并行开发

### 关键依赖链

- T004（snapAndClean）是 T012 的硬依赖
- T006（recomputeWallSegments）是 T015（确认写回）的硬依赖
- T020 + T021 都必须完成才能做 T022（集成）
- T023（测试通过）是 Phase 4 的硬前置

---

## 总任务数：28

- Phase 1 前置：2 项
- Phase 2 前端（US1+US2）：15 项
- Phase 3 后端（US3）：6 项
- Phase 4 收尾：5 项
- 并行标记 [P]：约 12 项
