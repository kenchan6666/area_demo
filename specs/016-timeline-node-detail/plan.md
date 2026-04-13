# Implementation Plan: 时间轴节点详情面板

**Branch**: `016-timeline-node-detail` | **Date**: 2026-04-13 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/016-timeline-node-detail/spec.md`

## Summary

为 `/progress` 甘特时间轴的每个已排期工作日节点（`DayProgressCell marker=filled`）添加点击交互：点击后从右侧滑出抽屉（桌面）或全屏抽屉（移动端），展示该工程项当日的任务提示（可编辑）、完成状态一键切换（未完成=红点，已完成=绿点）、完成时间戳、完成照片。节点详情数据全部持久化至后端 MongoDB，照片上传至后端返回持久 URL。

## Technical Context

**Language/Version**: Python 3.12（Backend）；TypeScript 5.x + React 19（Frontend）  
**Primary Dependencies**: FastAPI + pymongo（Backend）；React + Vite 5.x + React Router v6（Frontend，无新第三方库）  
**Storage**: MongoDB `floorplan_analyzer` DB，新增 `timeline_node_details` 集合；照片文件存储于后端 `Backend/static/uploads/timeline/` 目录，通过静态文件 URL 访问  
**Testing**: pytest（Backend）；Vitest（Frontend）  
**Target Platform**: Web（桌面 + 移动端响应式）  
**Project Type**: Web service（FastAPI）+ Web application（React SPA）  
**Performance Goals**: 详情面板在 300ms 内展开并显示内容；照片上传后缩略图即时显示  
**Constraints**: 不引入新第三方 UI 库；照片单文件限制 10MB；每节点最多 20 张照片  
**Scale/Scope**: 单项目约 15–30 个工程节点 × 最多 60 天 = ~900 个可点击格子；MVP 阶段无高并发要求

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 问题 | 状态 | 说明 |
|------|------|------|
| 1. 所属产品流 | ✅ PASS | `renovation-portal`，进度追踪核心功能 |
| 2. 是否变更后端契约或关键域语义 | ✅ PASS | 是——新增 `timeline_node_details` 集合、新增 API 路由 `/api/timeline/nodes/`；契约文件在 `contracts/` 中文档化 |
| 3. 是否采用 frontend-first 例外 | ✅ PASS | 否——遵守默认 backend-first 规则；先冻结 API 契约，再实现前端 |
| 4. 契约文件、验证任务与交付证据位置 | ✅ PASS | 契约：`contracts/timeline-node-api.md`；pytest 测试：`Backend/tests/test_timeline_nodes.py`；前端验证：lint + Vitest + 构建 |

**Constitution Check 结论**：全部通过，允许进入 Phase 0。

## Project Structure

### Documentation (this feature)

```text
specs/016-timeline-node-detail/
├── plan.md              # 本文件
├── research.md          # Phase 0 输出
├── data-model.md        # Phase 1 输出
├── quickstart.md        # Phase 1 输出
├── contracts/
│   └── timeline-node-api.md   # REST API 契约
└── tasks.md             # Phase 2 输出（/speckit.tasks 生成）
```

### Source Code (repository root)

```text
# Backend — 新增文件
Backend/app/routers/timeline_nodes.py        # 新路由
Backend/app/services/timeline_node_store.py  # MongoDB CRUD
Backend/app/models/timeline_node_models.py   # Pydantic 模型
Backend/static/uploads/timeline/             # 照片存储目录
Backend/tests/test_timeline_nodes.py         # pytest 测试

# Frontend — 新增文件
Frontend/src/features/progress/
├── components/
│   ├── NodeDetailDrawer.tsx     # 右侧 Drawer 容器（桌面/移动响应式）
│   ├── NodeDetailPanel.tsx      # 面板内容（提示、状态、时间、照片）
│   ├── NodeStatusToggle.tsx     # 一键切换完成状态按钮
│   └── NodePhotoGrid.tsx        # 照片缩略图网格
├── services/
│   └── timelineNodeService.ts   # API 调用层
└── types/
    └── timelineNode.ts          # 前端类型定义

# Frontend — 修改文件
Frontend/src/features/progress/components/DayProgressCell.tsx  # 添加点击 + 颜色
Frontend/src/features/progress/components/WorkItemRow.tsx      # 传递 nodeData + onNodeClick
Frontend/src/features/progress/components/GanttRows.tsx        # 传递 nodeDetails map
Frontend/src/features/progress/ProgressTrackingPage.tsx        # 管理 Drawer 状态
Frontend/src/features/progress/progressTracking.css            # Drawer + 节点颜色样式
```

**Structure Decision**: Web application（Option 2）。后端在 `Backend/`，前端在 `Frontend/`，遵守既有 monorepo 边界。新功能完全放在 `progress` feature 模块内，不跨模块污染。

## Complexity Tracking

> 无 Constitution Check 违规，此节留空。
