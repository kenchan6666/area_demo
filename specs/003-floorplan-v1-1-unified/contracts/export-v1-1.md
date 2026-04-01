# Contract: v1.1 结构化导出（FR-P13）

**Spec**: `specs/003-floorplan-v1-1-unified/spec.md`  
**Policy**: v1.1 **至少一种** CSV **或** JSON；另一种可在 v1.1.x；**发布清单**写明当期格式。

## 1. 建议端点（实现可调整，保持语义）

| 方法 | 路径（示例） | 说明 |
|------|----------------|------|
| `GET` | `/api/analyze/{analysis_id}/export?format=json` | 需已有 `analysis_id` 时 |
| `GET` | `/api/analyze/export?format=csv&request_id=...` | 或与最后一次分析会话绑定 |

**MVP 备选**：分析响应内嵌 **「导出 JSON」** 按钮所需数据已全量存在时，可先 **前端由内存生成 JSON 文件下载**，后端仅 CSV — 须在发布说明标注。

## 2. JSON 导出 schema（逻辑）

```json
{
  "export_version": "1.1",
  "total_area_input": 1500,
  "total_area_unit": "sqft",
  "rooms": [
    {
      "id": "room-1",
      "name": "客厅",
      "area_real": 420.5,
      "area_unit": "sqft",
      "low_confidence": false,
      "unnamed": false,
      "wall_segments": [
        {
          "segment_id": "seg-abc",
          "segment_type": "line",
          "length_real": 12.0,
          "length_unit": "ft",
          "neighbor_room_ids": ["room-2"],
          "neighbor_room_names": ["餐厅"]
        }
      ]
    }
  ],
  "door_closure_meta": {
    "enabled": false,
    "bridged_count": 0,
    "rejected_corridor_count": 0,
    "rejected_uncertain_count": 0
  }
}
```

## 3. CSV 导出（扁平化，可选列）

建议首行表头：

`room_id,room_name,area_real,area_unit,segment_id,segment_type,length_real,length_unit,neighbor_names,low_confidence,unnamed`

- 每个 **墙段** 一行；房间面积可 **重复每行** 或 **单独 summary 表**（二选一须在实现中固定并文档化）。

## 4. 错误

| 状态 | 条件 |
|------|------|
| `404` | 无对应分析会话 |
| `400` | `format` 不支持（当期未实现的格式） |

## 5. 认证

当前 Demo **无**强制鉴权；若部署暴露公网，应在 plan 外单独加 **rate limit / auth** 任务。
