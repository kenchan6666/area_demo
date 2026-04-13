# API Contract: Timeline Node Details

**Feature**: 016-timeline-node-detail  
**Base Path**: `/api/timeline/nodes`  
**Auth**: Bearer token（与现有 `/api/records` 路由一致，使用 `get_current_user` 依赖）  
**Content-Type**: `application/json`（照片上传端点除外，使用 `multipart/form-data`）

---

## Endpoints

### GET `/api/timeline/nodes/{project_id}/{item_code}/{date}`

获取单个节点详情。若记录不存在，返回含默认值的虚拟对象（不创建数据库记录）。

**Path Parameters**

| 参数 | 类型 | 说明 |
|------|------|------|
| `project_id` | string | 项目 ID，如 `proj-hk-001` |
| `item_code` | string | 工程项代码，如 `demolition` |
| `date` | string | 施工日，格式 `YYYY-MM-DD` |

**Response 200**

```json
{
  "project_id": "proj-hk-001",
  "item_code": "demolition",
  "date": "2026-06-01",
  "custom_prompt": null,
  "is_completed": false,
  "completed_at": null,
  "completion_photos": []
}
```

**Response 422** — `date` 格式不合法

---

### GET `/api/timeline/nodes/{project_id}`

批量获取某项目所有已有节点详情（仅返回数据库中存在的记录）。前端初始化时调用，用于构建节点状态 map。

**Query Parameters**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `date_from` | string | — | 可选，过滤起始日期（含） |
| `date_to` | string | — | 可选，过滤结束日期（含） |

**Response 200**

```json
{
  "nodes": [
    {
      "project_id": "proj-hk-001",
      "item_code": "demolition",
      "date": "2026-06-01",
      "custom_prompt": null,
      "is_completed": true,
      "completed_at": "2026-06-01T10:30:00Z",
      "completion_photos": [
        {
          "photo_id": "550e8400-e29b-41d4-a716-446655440000",
          "url": "/static/uploads/timeline/550e8400-e29b-41d4-a716-446655440000.jpg",
          "uploaded_at": "2026-06-01T10:28:00Z"
        }
      ]
    }
  ],
  "count": 1
}
```

---

### PUT `/api/timeline/nodes/{project_id}/{item_code}/{date}`

创建或更新节点详情（upsert 语义）。

**Request Body**

```json
{
  "custom_prompt": "請完成拆除工程，注意保留承重牆",
  "is_completed": true
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `custom_prompt` | string \| null | — | `null` 表示恢复默认；最长 200 字符 |
| `is_completed` | boolean | — | 切换完成状态；后端自动管理 `completed_at` |

**Response 200** — 返回更新后的完整节点对象（同 GET 响应结构）

**Response 422** — 字段验证失败

---

### POST `/api/timeline/nodes/{project_id}/{item_code}/{date}/photos`

上传完成照片。

**Request**: `multipart/form-data`

| 字段 | 类型 | 说明 |
|------|------|------|
| `file` | file | 图片文件，支持 JPEG / PNG / WebP，最大 10MB |

**Response 201**

```json
{
  "photo_id": "550e8400-e29b-41d4-a716-446655440000",
  "url": "/static/uploads/timeline/550e8400-e29b-41d4-a716-446655440000.jpg",
  "uploaded_at": "2026-06-01T10:28:00Z"
}
```

**Response 400** — 文件类型不支持或文件超过 10MB  
**Response 422** — 节点照片数量已达上限（20 张）

---

### DELETE `/api/timeline/nodes/{project_id}/{item_code}/{date}/photos/{photo_id}`

删除指定照片，同时删除磁盘上的文件。

**Response 204** — 删除成功，无响应体  
**Response 404** — 照片不存在

---

## 错误响应格式

所有错误响应遵循现有 FastAPI 惯例：

```json
{
  "detail": "错误描述信息"
}
```

---

## Mock 契约说明

前端实现初期可使用以下 mock 数据：

```typescript
// timelineNodeService.ts mock 模式
const MOCK_NODE: TimelineNodeDetail = {
  projectId: 'proj-hk-001',
  itemCode: 'demolition',
  date: '2026-06-01',
  customPrompt: null,
  isCompleted: false,
  completedAt: null,
  completionPhotos: [],
}
```

Mock 契约字段与真实 API 完全对应，可平滑替换为真实调用（Constitution III 合规）。

---

## 命名约定映射（后端 snake_case → 前端 camelCase）

| 后端字段 | 前端字段 |
|---------|---------|
| `project_id` | `projectId` |
| `item_code` | `itemCode` |
| `is_completed` | `isCompleted` |
| `completed_at` | `completedAt` |
| `completion_photos` | `completionPhotos` |
| `photo_id` | `photoId` |
| `uploaded_at` | `uploadedAt` |
| `custom_prompt` | `customPrompt` |
