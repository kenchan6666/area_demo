# Quickstart: 016 时间轴节点详情面板

**Branch**: `016-timeline-node-detail`  
**Date**: 2026-04-13

## 开发环境启动

```bash
# 后端（已在运行则无需重启）
cd Backend
poetry run python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 前端
cd Frontend
npm run dev
```

## 实现顺序

按 Constitution III（backend-first）执行：

### Step 1：后端——数据模型与存储层

1. 创建 `Backend/app/models/timeline_node_models.py`（Pydantic 模型）
2. 创建 `Backend/app/services/timeline_node_store.py`（MongoDB CRUD + 照片存储）
3. 在 `Backend/app/core/config.py` 的 `ensure_directories()` 中添加 `Backend/static/uploads/timeline/`
4. 创建 `Backend/app/routers/timeline_nodes.py`（5 个端点）
5. 在 `Backend/app/main.py` 中注册路由

### Step 2：后端——测试

6. 创建 `Backend/tests/test_timeline_nodes.py`
7. 运行 `cd Backend && poetry run pytest tests/test_timeline_nodes.py -v`

### Step 3：前端——类型与服务层

8. 创建 `Frontend/src/features/progress/types/timelineNode.ts`
9. 创建 `Frontend/src/features/progress/services/timelineNodeService.ts`

### Step 4：前端——组件

10. 修改 `DayProgressCell.tsx`：添加 `isCompleted` prop + `onNodeClick` 回调 + 颜色 CSS 类
11. 修改 `WorkItemRow.tsx`：接受 `nodeDetails` map + 传递 `onNodeClick`
12. 修改 `GanttRows.tsx`：接受 `nodeDetails` map + 传递给 `WorkItemRow`
13. 创建 `NodeStatusToggle.tsx`
14. 创建 `NodePhotoGrid.tsx`
15. 创建 `NodeDetailPanel.tsx`
16. 创建 `NodeDetailDrawer.tsx`（Drawer 容器，桌面右侧 + 移动全屏）

### Step 5：前端——集成

17. 修改 `ProgressTrackingPage.tsx`：管理 Drawer 开关状态、当前节点、调用 API 初始化

### Step 6：样式

18. 在 `progressTracking.css` 中添加：
    - `.node-pending`（红色圆点）
    - `.node-completed`（绿色圆点）
    - `.node-detail-drawer`（Drawer 容器）
    - `.node-detail-drawer--open`（滑入动画）
    - Drawer overlay

## 快速验证（本地）

```bash
# 1. 获取节点详情（应返回默认空节点）
curl http://localhost:8000/api/timeline/nodes/proj-hk-001/demolition/2026-06-01 \
  -H "Authorization: Bearer <token>"

# 2. 标记完成
curl -X PUT http://localhost:8000/api/timeline/nodes/proj-hk-001/demolition/2026-06-01 \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"is_completed": true}'

# 3. 上传照片
curl -X POST http://localhost:8000/api/timeline/nodes/proj-hk-001/demolition/2026-06-01/photos \
  -H "Authorization: Bearer <token>" \
  -F "file=@test.jpg"
```

## 关键约束提醒

- `custom_prompt` 为 `null` 时，前端展示：`請完成 ${item.nameZhHk} 工程`
- 节点颜色：`is_completed=true` → 绿色；`marker=filled && is_completed=false` → 红色；`marker=blank` → 无色
- Drawer 宽度：桌面 `min(400px, 40vw)`；移动端 `100vw × 100dvh`
- 照片上限：每节点 20 张，超出时上传按钮禁用并提示
