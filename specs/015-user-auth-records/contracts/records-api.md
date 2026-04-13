# Contract: 面积记录与报价记录 API

**Feature**: `015-user-auth-records`  
**Contract Type**: REST API（FastAPI 后端）  
**Base URL**: `/api/records`  
**Date**: 2026-04-10  
**Status**: 已冻结——所有端点均需有效 `access_token` Cookie

---

## 通用约定

- **认证**: 所有端点均需 `access_token` Cookie，缺失时返回 `401`
- **数据隔离**: 所有查询自动按当前登录用户的 `user_id` 过滤，不接受 `user_id` 参数
- **ID 格式**: MongoDB ObjectId 以字符串形式返回

---

## POST `/api/records/area`

保存面积计算记录。由前端在面积计算完成后自动调用（已登录时）。

**Request Body**:
```json
{
  "analysis_id": "abc123",
  "total_area_sqft": 1200.5,
  "total_area_sqm": 111.5,
  "rooms": [
    {
      "name": "主卧",
      "area_sqft": 200.0,
      "area_sqm": 18.6,
      "label": "master_bedroom"
    },
    {
      "name": "客厅",
      "area_sqft": 350.0,
      "area_sqm": 32.5,
      "label": "living_room"
    }
  ],
  "floor_plan_filename": "floor_plan_v2.jpg"
}
```

**Response 201**:
```json
{
  "id": "664a...",
  "user_id": "663f...",
  "analysis_id": "abc123",
  "total_area_sqft": 1200.5,
  "total_area_sqm": 111.5,
  "rooms": [...],
  "floor_plan_filename": "floor_plan_v2.jpg",
  "created_at": "2026-04-10T08:00:00Z"
}
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 401 | `"未登录"` | Cookie 缺失 / 无效 |
| 422 | validation errors | `total_area_sqft` ≤ 0 / `rooms` 为空 |

---

## GET `/api/records/area`

获取当前用户的面积计算历史列表（倒序，最新在前）。

**Query Params**:
- `limit`: int，默认 20，最大 100
- `offset`: int，默认 0（分页用）

**Response 200**:
```json
{
  "total": 5,
  "items": [
    {
      "id": "664a...",
      "total_area_sqft": 1200.5,
      "total_area_sqm": 111.5,
      "room_count": 6,
      "floor_plan_filename": "floor_plan_v2.jpg",
      "created_at": "2026-04-10T08:00:00Z"
    }
  ]
}
```

注：列表接口返回摘要字段，不含 `rooms` 详情（减少传输量）。

---

## GET `/api/records/area/{record_id}`

获取单条面积记录的完整详情（含所有房间数据）。

**Response 200**:
```json
{
  "id": "664a...",
  "user_id": "663f...",
  "analysis_id": "abc123",
  "total_area_sqft": 1200.5,
  "total_area_sqm": 111.5,
  "rooms": [...],
  "floor_plan_filename": "floor_plan_v2.jpg",
  "created_at": "2026-04-10T08:00:00Z"
}
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 404 | `"记录不存在"` | ID 不存在，或属于其他用户 |

---

## POST `/api/records/quote`

保存报价记录。由前端在报价生成后自动调用（已登录时）。

**Request Body**:
```json
{
  "area_record_id": "664a...",
  "total_low": 80000,
  "total_high": 120000,
  "line_items": [
    {
      "room_name": "主卧",
      "category": "地板",
      "unit": "sqft",
      "quantity": 200.0,
      "unit_cost_low": 50,
      "unit_cost_high": 80,
      "subtotal_low": 10000,
      "subtotal_high": 16000
    }
  ],
  "notes": "含人工费，不含材料损耗"
}
```

**Response 201**:
```json
{
  "id": "665b...",
  "user_id": "663f...",
  "area_record_id": "664a...",
  "total_low": 80000,
  "total_high": 120000,
  "currency": "HKD",
  "line_items": [...],
  "notes": "含人工费，不含材料损耗",
  "created_at": "2026-04-10T08:30:00Z"
}
```

---

## GET `/api/records/quote`

获取当前用户的报价历史列表（倒序）。

**Query Params**: `limit`（默认 20）、`offset`（默认 0）、`area_record_id`（可选，过滤关联记录）

**Response 200**:
```json
{
  "total": 3,
  "items": [
    {
      "id": "665b...",
      "area_record_id": "664a...",
      "total_low": 80000,
      "total_high": 120000,
      "currency": "HKD",
      "line_item_count": 12,
      "created_at": "2026-04-10T08:30:00Z"
    }
  ]
}
```

---

## GET `/api/records/quote/{record_id}`

获取单条报价记录完整详情（含所有明细项）。

**Response 200**:
```json
{
  "id": "665b...",
  "user_id": "663f...",
  "area_record_id": "664a...",
  "total_low": 80000,
  "total_high": 120000,
  "currency": "HKD",
  "line_items": [...],
  "notes": "...",
  "created_at": "2026-04-10T08:30:00Z"
}
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 404 | `"记录不存在"` | ID 不存在，或属于其他用户 |

---

## 存储钩子调用方（前端）

面积计算和报价记录的自动保存由**前端**在结果展示完成后异步触发，不阻塞 UI：

```typescript
// 面积计算完成后
if (authStore.isAuthenticated && analysisResult) {
  authClient.saveAreaRecord({
    analysis_id: analysisResult.id,
    total_area_sqft: analysisResult.totalAreaSqft,
    // ...
  }).catch(err => console.warn('Area record save failed (non-blocking)', err))
}

// 报价生成后
if (authStore.isAuthenticated && quoteResult) {
  authClient.saveQuoteRecord({
    area_record_id: currentAreaRecordId,
    total_low: quoteResult.totalLow,
    // ...
  }).catch(err => console.warn('Quote record save failed (non-blocking)', err))
}
```
