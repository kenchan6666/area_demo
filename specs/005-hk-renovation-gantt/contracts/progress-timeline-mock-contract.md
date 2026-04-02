# Progress Timeline Mock Contract

## Contract Metadata

- contractVersion: `1.0.0-mock`
- stream: `renovation-portal`
- compatibility: Backward compatible for additive fields only; breaking field changes require version bump.

## 1. Generate Timeline

### Request
```json
{
  "projectId": "proj-hk-001",
  "startDate": "2026-06-01",
  "sizeRange": "500_800_sqft",
  "calendarMode": "fixed_45",
  "holidays": ["2026-07-01"]
}
```

### Response
```json
{
  "chartTitle": "香港家居裝修工程進度表 (Hong Kong Home Renovation Progress Chart) - 平台標準版",
  "totalCalendarDays": 45,
  "workItems": [
    {
      "itemCode": "setting_out",
      "sequence": 1,
      "nameZhHk": "放樣工程",
      "defaultDurationDays": 2,
      "effectiveDurationDays": 2,
      "startDate": "2026-06-01",
      "endDate": "2026-06-02",
      "applicability": "applicable",
      "status": "not_started"
    }
  ],
  "dailyGrid": [
    {
      "itemCode": "setting_out",
      "dayIndex": 1,
      "date": "2026-06-01",
      "marker": "filled",
      "isHoliday": false,
      "isWorkingDay": true
    }
  ]
}
```

## 2. Daily Check-in

### Request
```json
{
  "projectId": "proj-hk-001",
  "itemCode": "plumbing_electrical",
  "progressPercent": 35,
  "mediaList": [
    {
      "type": "photo",
      "url": "mock://photo/2026-06-08-01"
    }
  ],
  "updatedAt": "2026-06-08T18:05:00+08:00",
  "comment": "線槽已完成客廳區段"
}
```

### Validation Rules
- `progressPercent`: required, 0..100
- `mediaList`: required, minItems = 1
- `updatedAt`: required, ISO datetime

### Response
```json
{
  "accepted": true,
  "checkInId": "chk-001",
  "itemStatus": "in_progress"
}
```

## 3. Alert Evaluation

### Response Shape
```json
{
  "alerts": [
    {
      "alertId": "alt-001",
      "itemCode": "painting",
      "alertType": "overdue_3_days",
      "triggeredAt": "2026-07-10T09:00:00+08:00",
      "resolved": false
    },
    {
      "alertId": "alt-002",
      "itemCode": "ceiling",
      "alertType": "no_checkin_3_days",
      "triggeredAt": "2026-06-20T09:00:00+08:00",
      "resolved": false
    }
  ]
}
```

## 4. Acceptance + Payment Summary

### Response Shape
```json
{
  "depositPercent": 20,
  "milestones": [
    {
      "milestoneId": "ms-tiling",
      "title": "泥水工程驗收",
      "linkedItemCodes": ["masonry"],
      "acceptanceStatus": "accepted",
      "paymentStatus": "approved",
      "amountPercent": 25
    }
  ]
}
```

## 5. Compatibility Notes
- `calendarMode` 必須存在，且僅允許 `fixed_45` 或 `holiday_extend`。
- `workItems` 必須固定輸出 15 列；不適用工序以 `applicability=not_applicable` + `effectiveDurationDays=0` 表示。
- `dailyGrid.dayIndex` 必須落在 1..45（標準版）。
- `chartTitle`, `totalCalendarDays`, `workItems`, `dailyGrid` 為 Generate Timeline Response 必填欄位。
- `workItems` 物件中的 `itemCode`, `sequence`, `nameZhHk`, `effectiveDurationDays`, `applicability`, `status` 為必填欄位。
- `startDate` 與 `endDate` 在 `applicability=not_applicable` 時可為空字串或省略，其餘情境必填。
- 新增欄位必須採 optional 方式加入，不得移除既有必填欄位。
