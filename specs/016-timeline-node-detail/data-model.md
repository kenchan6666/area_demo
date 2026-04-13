# Data Model: 016 时间轴节点详情面板

**Phase**: 1 — Design & Contracts  
**Date**: 2026-04-13  
**Branch**: `016-timeline-node-detail`

---

## MongoDB 集合：`timeline_node_details`

### 文档结构

```json
{
  "_id": ObjectId,
  "project_id": "proj-hk-001",
  "item_code": "demolition",
  "date": "2026-06-01",
  "custom_prompt": "請完成拆除工程",
  "is_completed": false,
  "completed_at": null,
  "completion_photos": [
    {
      "photo_id": "uuid-v4",
      "url": "/static/uploads/timeline/uuid-v4.jpg",
      "uploaded_at": "2026-06-01T10:30:00Z"
    }
  ],
  "created_at": "2026-06-01T08:00:00Z",
  "updated_at": "2026-06-01T10:30:00Z"
}
```

### 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `project_id` | string | ✓ | 项目标识，MVP 固定为 `proj-hk-001` |
| `item_code` | string | ✓ | 工程项代码，对应 `WorkItemTimeline.itemCode` |
| `date` | string (ISO 8601) | ✓ | 施工日，格式 `YYYY-MM-DD` |
| `custom_prompt` | string | — | 自定义任务提示；`null` 时前端展示默认文案 |
| `is_completed` | boolean | ✓ | 完成状态，默认 `false` |
| `completed_at` | string (ISO 8601) \| null | — | 标记完成的 UTC 时间；取消完成时置为 `null` |
| `completion_photos` | array | ✓ | 完成照片列表，默认 `[]` |
| `completion_photos[].photo_id` | string (UUID) | ✓ | 照片唯一 ID |
| `completion_photos[].url` | string | ✓ | 照片访问 URL（相对路径） |
| `completion_photos[].uploaded_at` | string (ISO 8601) | ✓ | 上传时间 |
| `created_at` | datetime | ✓ | 文档首次创建时间 |
| `updated_at` | datetime | ✓ | 文档最近更新时间 |

### 索引

```python
# 唯一复合索引：同一项目同一工程项同一天只有一条记录
collection.create_index(
    [("project_id", 1), ("item_code", 1), ("date", 1)],
    unique=True
)
# 查询优化：按项目批量拉取（前端初始化时批量加载当前项目所有节点详情）
collection.create_index([("project_id", 1), ("date", 1)])
```

### 状态转换

```
未创建
  │ POST（首次访问/首次修改）
  ▼
is_completed=false  ←──── 用户点击"取消完成"
  │ 用户点击"完成"
  ▼
is_completed=true，completed_at=<now>
```

### 验证规则

- `date` 必须符合 `YYYY-MM-DD` 格式。
- `completion_photos` 数组长度上限：20 条（后端验证）。
- `custom_prompt` 长度上限：200 字符。
- 照片文件：仅接受 `image/jpeg`、`image/png`、`image/webp`；单文件最大 10MB。

---

## 前端类型定义

### `timelineNode.ts`

```typescript
export interface CompletionPhoto {
  photoId: string
  url: string
  uploadedAt: string
}

export interface TimelineNodeDetail {
  projectId: string
  itemCode: string
  date: string
  customPrompt: string | null
  isCompleted: boolean
  completedAt: string | null
  completionPhotos: CompletionPhoto[]
}

// 衍生类型：前端 UI 用，合并工程项名称
export interface NodeDetailWithMeta extends TimelineNodeDetail {
  itemNameZhHk: string   // 来自 WorkItemTimeline.nameZhHk
}

// API 请求体
export interface UpdateNodeDetailRequest {
  customPrompt?: string | null
  isCompleted?: boolean
}

// 上传照片响应
export interface UploadPhotoResponse {
  photoId: string
  url: string
  uploadedAt: string
}
```

### `DayProgressCell` 扩展（颜色状态）

`DayProgressCell` 新增 `isCompleted` prop，用于控制节点颜色：
- `isCompleted === true` → CSS class `node-completed`（绿色）
- `isCompleted === false`（或 undefined）且 `marker === 'filled'` → CSS class `node-pending`（红色）
- `marker === 'blank'` → 无色，不可点击

---

## 文件存储结构

```text
Backend/static/uploads/timeline/
└── {photo_id}.{ext}    # 例：550e8400-e29b-41d4-a716-446655440000.jpg
```

照片访问 URL（相对）：`/static/uploads/timeline/{photo_id}.{ext}`  
开发环境完整 URL：`http://localhost:8000/static/uploads/timeline/{photo_id}.{ext}`

---

## 与现有实体的关系

```
WorkItemTimeline (前端内存)
  │ itemCode ──────────────┐
  │                        │
DailyProgressCell           │
  │ itemCode + date ────────┤
  │                        ▼
                   TimelineNodeDetail (MongoDB)
                   [project_id, item_code, date]
```

`TimelineNodeDetail` 是对 `DailyProgressCell` 的持久化扩展，不修改现有 `WorkItemTimeline` 或 `DailyProgressCell` 数据结构。
