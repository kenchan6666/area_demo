# Tasks: 时间轴节点详情面�?

**Input**: Design documents from `/specs/016-timeline-node-detail/`  
**Branch**: `016-timeline-node-detail`  
**Prerequisites**: plan.md �?spec.md �?research.md �?data-model.md �?contracts/ �?quickstart.md �?

**Organization**: 按用户故事分阶段，每个故事独立可测。测试不在强制范围内，但关键后端路由包含基础 pytest 覆盖�?

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件，无未完成依赖）
- **[Story]**: 对应 spec.md 用户故事（US1–US4�?
- 路径以仓库根为基�?

---

## Phase 1: Setup（共享基础设施�?

**Purpose**: 目录、静态文件挂载、路由注册等一次性初始化

- [x] T001 �?`Backend/app/core/config.py` �?`ensure_directories()` 中添�?`Backend/static/uploads/timeline/` 目录创建
- [x] T002 确认 `Backend/app/main.py` 已挂�?`/static` 静态文件路由（`StaticFiles`），如尚未挂载则补充
- [x] T003 [P] 创建 `Backend/app/models/timeline_node_models.py`，定�?Pydantic 模型：`TimelineNodeDetail`、`UpdateNodeDetailRequest`、`UploadPhotoResponse`，字段与 `contracts/timeline-node-api.md` 完全对应
- [x] T004 [P] 创建 `Frontend/src/features/progress/types/timelineNode.ts`，定�?`CompletionPhoto`、`TimelineNodeDetail`、`NodeDetailWithMeta`、`UpdateNodeDetailRequest`、`UploadPhotoResponse` 接口

**Checkpoint**: 静态文件目录自动创建，Pydantic 模型与前端类型文件就�?

---

## Phase 2: Foundational（阻塞所有用户故事的核心基础�?

**Purpose**: MongoDB 存储层、后端路由、前�?API 服务层——所有用户故事均依赖这些

**⚠️ CRITICAL**: 所有用户故事必须等本阶段完成才能开�?

- [x] T005 创建 `Backend/app/services/timeline_node_store.py`，实现：`get_node_detail(project_id, item_code, date)`、`upsert_node_detail(project_id, item_code, date, data)`、`list_project_nodes(project_id, date_from?, date_to?)`、`add_photo(project_id, item_code, date, photo_data)`、`remove_photo(project_id, item_code, date, photo_id)`；含复合唯一索引创建
- [x] T006 创建 `Backend/app/routers/timeline_nodes.py`，实�?5 个端点（参�?`contracts/timeline-node-api.md`）：`GET /{project_id}/{item_code}/{date}`、`GET /{project_id}`、`PUT /{project_id}/{item_code}/{date}`、`POST /{project_id}/{item_code}/{date}/photos`、`DELETE /{project_id}/{item_code}/{date}/photos/{photo_id}`；`PUT` 端点须自动管�?`completed_at`（设�?null �?now�?
- [x] T007 �?`Backend/app/main.py` 中注�?`timeline_nodes.router`（`prefix="/api/timeline/nodes"`，`tags=["timeline-nodes"]`�?
- [x] T008 创建 `Frontend/src/features/progress/services/timelineNodeService.ts`，实现：`getNodeDetail(projectId, itemCode, date)`、`listProjectNodes(projectId, dateFrom?, dateTo?)`、`updateNodeDetail(projectId, itemCode, date, data)`、`uploadPhoto(projectId, itemCode, date, file)`、`deletePhoto(projectId, itemCode, date, photoId)`；Mock 模式下返�?`contracts/timeline-node-api.md` 定义�?mock 数据，通过环境变量 `VITE_USE_MOCK_NODES` 切换

**Checkpoint**: `curl http://localhost:8000/api/timeline/nodes/proj-hk-001/demolition/2026-06-01` 返回默认空节点；前端 service 可调�?

---

## Phase 3: User Story 1 - 点击节点查看详情（Priority: P1）�?MVP

**Goal**: 用户点击时间轴上任意已排期节点（红色/绿色圆点），右侧弹出详情 Drawer，显示工程名称、默认任务提示、当前完成状态与时间

**Independent Test**: 打开 `/progress` �?生成时间�?�?点击任意 `filled` 格子 �?确认 Drawer 从右侧滑出，显示「請完成 [工程名稱] 工程」提示文字，以及是否完成状态和完成时间（未完成显示「未完成」）

### Implementation for User Story 1

- [x] T009 [P] [US1] 修改 `Frontend/src/features/progress/components/DayProgressCell.tsx`：添�?`isCompleted?: boolean`、`onNodeClick?: (itemCode: string, date: string) => void` props；`marker==='filled'` 时添�?`cursor: pointer`、CSS class `node-pending`（红）或 `node-completed`（绿）；绑定 `onClick` 事件
- [x] T010 [P] [US1] 修改 `Frontend/src/features/progress/components/WorkItemRow.tsx`：接�?`nodeCompletionMap?: Record<string, boolean>`（key=`${itemCode}-${date}`）和 `onNodeClick` props；向每个 `DayProgressCell` 传�?`isCompleted` �?`onNodeClick`
- [x] T011 [US1] 修改 `Frontend/src/features/progress/components/GanttRows.tsx`：接�?`nodeCompletionMap` �?`onNodeClick` props 并向下传递给 `WorkItemRow`
- [x] T012 [US1] 创建 `Frontend/src/features/progress/components/NodeDetailPanel.tsx`：接�?`node: NodeDetailWithMeta | null` prop，展示：工程名称标题、任务提示文字（`customPrompt` 或默认文案）、完成状态文字、完成时间（或「未完成」）、照片区域占位符；此阶段为只读展�?
- [x] T013 [US1] 创建 `Frontend/src/features/progress/components/NodeDetailDrawer.tsx`：接�?`isOpen`、`onClose`、`children` props；桌面端�?768px）实现右侧滑�?Drawer（`position: fixed; right: 0; width: min(400px, 40vw)`）；移动端（�?68px）实现全屏抽屉；含半透明遮罩层和关闭按钮；使�?CSS transition 实现 `transform: translateX(100%)` �?`translateX(0)` 动画
- [x] T014 [US1] 修改 `Frontend/src/features/progress/ProgressTrackingPage.tsx`：添�?`activeNode: NodeDetailWithMeta | null` 状态；页面挂载时调�?`listProjectNodes` 批量加载节点详情并构�?`nodeCompletionMap`；实�?`handleNodeClick(itemCode, date)` �?调用 `getNodeDetail` �?设置 `activeNode`；渲�?`<NodeDetailDrawer>` �?`<NodeDetailPanel>`
- [x] T015 [US1] �?`Frontend/src/features/progress/progressTracking.css` 中添加样式：`.node-pending`（红色圆点，`background: #ef4444`）、`.node-completed`（绿色圆点，`background: #22c55e`）、`.day-progress-cell[data-clickable]`（hover 效果）、`.node-detail-drawer`（Drawer 容器）、`.node-detail-drawer--open`（滑入状态）、`.node-detail-overlay`（半透明遮罩）、`.node-detail-panel`（面板内容区�?

**Checkpoint**: US1 完整可用——点击节�?�?Drawer 滑出 �?展示任务提示与状态；节点颜色区分�?绿；点击遮罩或关闭按钮收�?

---

## Phase 4: User Story 2 - 编辑任务提示文字（Priority: P2�?

**Goal**: 用户可在详情面板中点击提示文字进入编辑模式，修改后保存，下次打开时显示自定义文案；清空则恢复默认

**Independent Test**: 打开任意节点详情 �?点击提示文字区域 �?出现输入框（预填现有文字）→ 修改内容 �?保存 �?关闭再重新打开同一节点 �?确认显示更新后的文字

### Implementation for User Story 2

- [x] T016 [US2] 修改 `Frontend/src/features/progress/components/NodeDetailPanel.tsx`：添加编辑模式状态（`isEditingPrompt`）；点击提示文字区域切换�?`<textarea>` 输入框，预填当前文字；显示「保存」和「取消」按钮；保存时调�?`updateNodeDetail({ customPrompt: value })`；值为空字符串时传 `null`（后端返�?null，前端渲染默认文案）；保存成功后退出编辑模式并刷新 `activeNode`
- [x] T017 [US2] �?`Frontend/src/features/progress/progressTracking.css` 中添加编辑态样式：`.prompt-edit-textarea`（输入框尺寸、边框）、`.prompt-actions`（保�?取消按钮布局�?

**Checkpoint**: US2 完整可用——编辑提示文字并保存，重新打开节点确认持久化；清空后恢复默认文案「請完成 [工程名稱] 工程�?

---

## Phase 5: User Story 3 - 标记完成状态（Priority: P2�?

**Goal**: 用户可在详情面板中一键切换工程节点的完成状态；完成后节点颜色变绿，未完成为红色；完成时间自动记录，取消时清�?

**Independent Test**: 打开节点详情 �?点击状态切换按�?�?节点变绿 + 显示完成时间 �?再次点击 �?节点变红 + 完成时间消失 �?刷新页面后状态保�?

### Implementation for User Story 3

- [x] T018 [US3] 创建 `Frontend/src/features/progress/components/NodeStatusToggle.tsx`：接�?`isCompleted: boolean`、`completedAt: string | null`、`onToggle: () => Promise<void>` props；渲染一个大型切换按钮，未完成状态显示「標記為完成 ✓」（红色调），已完成状态显示「已完成 ✓」（绿色调）+ 完成时间；点击时调用 `onToggle` 并显�?loading 状态（防止重复点击�?
- [x] T019 [US3] 修改 `Frontend/src/features/progress/components/NodeDetailPanel.tsx`：嵌�?`<NodeStatusToggle>`；`onToggle` 回调调用 `updateNodeDetail({ isCompleted: !node.isCompleted })`；更新成功后同步刷新父组�?`activeNode` 状态及 `nodeCompletionMap`（保证时间轴圆点颜色即时更新�?
- [x] T020 [US3] 修改 `Frontend/src/features/progress/ProgressTrackingPage.tsx`：`handleNodeDetailUpdate` 函数更新 `nodeCompletionMap` 中对�?key 的值，触发 `GanttRows` 重渲染；实现乐观更新（先更新 UI，API 失败时回滚）
- [x] T021 [US3] �?`Frontend/src/features/progress/progressTracking.css` 中添加：`.status-toggle-btn`（按钮基础样式）、`.status-toggle-btn--completed`（绿色状态）、`.status-toggle-btn--pending`（红色状态）、`.status-toggle-btn--loading`（禁�?加载中）

**Checkpoint**: US3 完整可用——一键切换完成状态，时间轴圆点颜色即时变化，刷新页面后颜色与数据库一�?

---

## Phase 6: User Story 4 - 上传完成照片（Priority: P3�?

**Goal**: 用户可在详情面板中上传一张或多张完成照片，以缩略图网格展示；点击缩略图可查看大图；支持删除单张照�?

**Independent Test**: 打开节点详情 �?点击上传区域 �?选择图片 �?缩略图即时显�?�?关闭并重新打开节点 �?照片仍在 �?点击缩略图查看全屏大�?�?点击删除按钮确认照片消失

### Implementation for User Story 4

- [x] T022 [P] [US4] 创建 `Frontend/src/features/progress/components/NodePhotoGrid.tsx`：接�?`photos: CompletionPhoto[]`、`onUpload: (file: File) => Promise<void>`、`onDelete: (photoId: string) => Promise<void>`、`uploading: boolean` props；渲染照片缩略图网格（CSS grid，每�?3 列）；每张照片右上角显示删除按钮（×）；底部显示上传区域（`<input type="file" accept="image/*">`），照片数量 �?20 时隐藏上传按钮并显示「已達上�?(20�?」；点击缩略图触发全屏大图预览（简单的 `<dialog>` 元素�?fullscreen overlay�?
- [x] T023 [US4] 修改 `Frontend/src/features/progress/components/NodeDetailPanel.tsx`：嵌�?`<NodePhotoGrid>`；实�?`handlePhotoUpload(file)` �?调用 `uploadPhoto` �?追加�?`node.completionPhotos`（乐观更新）；实�?`handlePhotoDelete(photoId)` �?调用 `deletePhoto` �?从列表移除；`uploading` 状态管理防止并发上�?
- [x] T024 [US4] �?`Frontend/src/features/progress/progressTracking.css` 中添加：`.photo-grid`（CSS grid 布局）、`.photo-thumb`（缩略图尺寸、圆角）、`.photo-thumb__delete`（删除按钮定位）、`.photo-upload-area`（上传区域虚线框样式）、`.photo-fullscreen`（全屏预�?overlay�?

**Checkpoint**: US4 完整可用——上传照片即时显示缩略图，刷新后照片持久存在，可查看大图，可删除

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: 边界情况、错误处理、后端测试、构建验�?

- [x] T025 [P] 创建 `Backend/tests/test_timeline_nodes.py`：覆�?GET（无记录时返回默认值）、PUT（upsert 语义、`completed_at` 自动管理）、POST 照片（文件类型验证）、DELETE 照片�?04 处理）；使用 TestClient + pymongo-mock 或测试用 MongoDB
- [x] T026 [P] �?`Frontend/src/features/progress/components/NodeDetailPanel.tsx` �?`NodeDetailDrawer.tsx` 中补充加载中状态（skeleton �?spinner）和错误状态（API 失败时显示提�?+ 重试按钮�?
- [x] T027 处理快速连续点击多个节点的场景：在 `ProgressTrackingPage.tsx` �?`handleNodeClick` 中添�?`loadingNode` 状态，防止 Drawer 同时接收两个节点的数�?
- [x] T028 处理节点�?`startDate`（尚未排期）的边界情况：`NodeDetailPanel.tsx` 中完成时间字段显示「待排期」而非报错
- [x] T029 [P] 运行前端构建验证：`cd Frontend && npm run build`，确�?TypeScript 编译无错�?
- [x] T030 [P] 运行后端 lint：`cd Backend && poetry run ruff check app/routers/timeline_nodes.py app/services/timeline_node_store.py app/models/timeline_node_models.py`
- [x] T031 �?`specs/016-timeline-node-detail/quickstart.md` 执行端到端快速验证（curl 命令），确认 API 正常响应

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 无依赖——可立即开始，T003 / T004 可并�?
- **Foundational (Phase 2)**: 依赖 Phase 1 完成—�?*阻塞所有用户故�?*
  - T005 �?T006（store 先于 router）→ T007（注册路由）
  - T008 独立于后端，可与 T005–T007 并行
- **US1 (Phase 3)**: 依赖 Phase 2 完成，T009/T010 可并行，T011→T012→T013→T014 依序，T015 可贯穿整�?Phase 3
- **US2 (Phase 4)**: 依赖 Phase 3 完成（需要面板组件存在）
- **US3 (Phase 5)**: 依赖 Phase 3 完成；与 US2 可并行开发（不同组件�?
- **US4 (Phase 6)**: 依赖 Phase 3 完成；与 US2/US3 可并行开�?
- **Polish (Phase 7)**: 依赖期望的用户故事阶段完�?

### User Story Dependencies

- **US1 (P1)**: Phase 2 完成后即可开�?——MVP 最小交付单�?
- **US2 (P2)**: 依赖 US1（NodeDetailPanel 已存在）——可�?US1 checkpoint 后立即开�?
- **US3 (P2)**: 依赖 US1（NodeDetailPanel 已存在）——与 US2 可并�?
- **US4 (P3)**: 依赖 US1（NodeDetailPanel 已存在）——优先级最�?

### Parallel Opportunities

- T003 / T004：Setup 阶段并行（后�?Pydantic 模型 + 前端 TypeScript 类型�?
- T008（前�?service）与 T005–T007（后�?store+router）：完全并行
- T009 / T010：US1 前端节点颜色修改与行组件修改并行
- T016（US2 编辑�? T018（US3 状态切换）/ T022（US4 照片网格）：三者修改不同组件，可并�?
- T025 / T026 / T029 / T030：Polish 阶段并行执行

---

## Parallel Example: Phase 2

```text
# 并行执行�?
Task A: T005 创建 timeline_node_store.py（后端）
Task B: T008 创建 timelineNodeService.ts（前端）

# Task A 完成后继续：
Task A: T006 创建 timeline_nodes.py 路由
Task A: T007 �?main.py 注册路由
```

## Parallel Example: US1

```text
# 并行执行（T009 + T010 不同文件）：
Task A: T009 修改 DayProgressCell.tsx（添加点�?颜色�?
Task B: T010 修改 WorkItemRow.tsx（传�?nodeCompletionMap�?

# 上面完成后继续：
Task: T011 修改 GanttRows.tsx
Task: T012 创建 NodeDetailPanel.tsx（只读展示）
Task: T013 创建 NodeDetailDrawer.tsx（容器）
Task: T014 修改 ProgressTrackingPage.tsx（集成）

# 贯穿整个 Phase 3�?
Task: T015 progressTracking.css 节点颜色 + Drawer 样式
```

---

## Implementation Strategy

### MVP First（仅 US1�?

1. 完成 Phase 1: Setup
2. 完成 Phase 2: Foundational�?*关键阻塞**�?
3. 完成 Phase 3: US1（点击查看详情）
4. **停止并验�?*：点击甘特图节点，Drawer 滑出，显示工程信�?
5. 可演示的 MVP 已就�?

### Incremental Delivery

1. Phase 1 + 2 �?基础就绪
2. Phase 3（US1）→ 可点击节点查看详�?�?**演示**
3. Phase 4（US2）→ 可编辑任务提�?�?**演示**
4. Phase 5（US3）→ 可标记完成，颜色实时变化 �?**演示**
5. Phase 6（US4）→ 可上传完成照�?�?**演示**
6. Phase 7 �?清理、测试、构建验�?�?**交付**

---

## Notes

- [P] 任务 = 不同文件，无未完成依赖，可并�?
- [US?] 标签追溯任务�?spec.md 用户故事
- 每个用户故事阶段结束均有 Checkpoint 验证�?
- Commit 建议：每�?Phase 至少一次，Checkpoint 验证通过后提�?
- `custom_prompt === null` 时，前端务必渲染默认文案（不得显�?"null"�?
- 照片删除需同时删除磁盘文件（`timeline_node_store.py` 中处理）
- `completed_at` 由后端自动管理：`is_completed=true` 时设�?`datetime.now(UTC)`，`false` 时置�?`null`
