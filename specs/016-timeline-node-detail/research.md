# Research: 016 时间轴节点详情面板

**Phase**: 0 — Outline & Research  
**Date**: 2026-04-13  
**Branch**: `016-timeline-node-detail`

---

## 决策 1：照片文件存储方案

**Decision**: 照片文件存储于后端本地目录 `Backend/static/uploads/timeline/`，通过 FastAPI `StaticFiles` mount 提供 HTTP 访问，数据库只存 URL 路径。

**Rationale**:
- 项目已有本地 `Backend/static/` 目录用于静态资源（analyze.py 中 `StaticFiles` 已 mount）。
- MVP 阶段无云存储预算/授权（Constitution 禁止无批准的付费云 API）。
- 照片 URL 形如 `/static/uploads/timeline/{uuid}.jpg`，未来迁移至 S3/OSS 只需修改存储层，数据库字段 `url` 不变。

**Alternatives considered**:
- Base64 存 MongoDB：单文档大小超 16MB 限制风险，查询性能差，已排除。
- 外部云存储（AWS S3）：Constitution 约束不允许，已排除。

---

## 决策 2：节点详情的 MongoDB 文档标识键

**Decision**: 以 `(project_id, item_code, date)` 三元组作为复合唯一索引，每个节点详情对应时间轴上某个工程项在某一天的记录。

**Rationale**:
- `item_code` 标识工程类型（如 `demolition`）。
- `date` 标识具体施工日（ISO 8601 `YYYY-MM-DD`）。
- `project_id` 标识所属项目（MVP 阶段固定为 `proj-hk-001`，后续扩展只需传入不同 ID）。
- 三元组唯一确定一个可点击的 Gantt 格子，与前端的 `DayProgressCell` 数据模型直接对应。

**Alternatives considered**:
- 以 `check_in_id`（现有 CheckInRecord）扩展：CheckIn 是打卡记录，节点详情是独立的任务管理概念，混合会污染现有语义，已排除。
- 纯 UUID 主键：需要额外的索引查询，且前端无法直接构造请求键，已排除。

---

## 决策 3：Drawer 组件实现（无第三方库）

**Decision**: 使用纯 CSS + React state 实现右侧滑入 Drawer，不引入 Radix UI / Headless UI / MUI 等第三方组件库。

**Rationale**:
- Constitution 及现有架构规则：不引入新第三方依赖（spec 澄清 Q5 已确认）。
- 项目现有样式体系基于 `portal-card` CSS 类 + 自定义 CSS，Drawer 可用 `position: fixed; right: 0; transform: translateX(100%)` + CSS transition 实现。
- 移动端全屏 Drawer 与桌面端侧边 Drawer 通过 `@media (max-width: 768px)` 媒体查询区分，逻辑共用同一组件。

**Alternatives considered**:
- Radix UI Dialog/Sheet：需要新增依赖，已排除。
- Portal + Modal overlay（居中）：用户明确要求右侧滑出，已排除（Q5 答案）。

---

## 决策 4：照片上传协议

**Decision**: `multipart/form-data` POST，单次上传一个文件，后端返回 `{ photo_id, url }`；前端上传后立即追加到本地 state，无需刷新整个节点。

**Rationale**:
- 与现有 FastAPI 模式一致（`UploadFile` 参数）。
- 单文件上传失败时影响范围最小，重试简单。
- 返回持久 URL 后前端可立即渲染缩略图（SC-003 要求上传后即时显示）。

**Alternatives considered**:
- Base64 JSON body：文件大小增加约 33%，已排除。
- 批量上传：增加前端复杂度，MVP 不需要，已排除。

---

## 决策 5：节点完成状态与现有 WorkItemStatus 的关系

**Decision**: `timeline_node_details` 文档中的 `is_completed` 字段独立于 `WorkItemTimeline.status`（`not_started / in_progress / completed / delayed`）。本期两者不自动同步，是并行存在的两套状态模型。

**Rationale**:
- `WorkItemTimeline.status` 是整个工程项的宏观状态（由系统/调度逻辑管理）。
- `is_completed` 是某一天节点的微观打卡状态（由用户手动标记）。
- 未来面积计算流程挂钩时再决定如何聚合，本期不耦合可避免破坏现有进度逻辑。

**Alternatives considered**:
- 写入时同步更新 `WorkItemTimeline.status`：会影响甘特图生成逻辑，风险高，已排除。

---

## 技术依赖确认

| 依赖项 | 现状 | 本期行动 |
|--------|------|---------|
| FastAPI StaticFiles | 已在 analyze.py 中 mount `/static` | 确认 `Backend/static/uploads/timeline/` 目录由 lifespan 自动创建 |
| pymongo | 已在 records_store.py 使用 | 直接复用 `_get_db()` 模式新建 `timeline_node_store.py` |
| React + TypeScript | 已有 | 新组件遵循现有 feature 结构 |
| CSS Drawer | 无 | 纯 CSS 实现，追加到 `progressTracking.css` |
| 照片 URL 前缀 | 未确认 | 使用 `http://localhost:8000/static/uploads/timeline/` 开发环境；生产由环境变量 `BACKEND_URL` 控制 |

---

## 所有 NEEDS CLARIFICATION 已解决

Phase 0 无遗留未决项，可进入 Phase 1 设计。
