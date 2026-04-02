# Phase 1 Data Model - 香港家居裝修工程進度表（Frontend Mock Data）

## 1. RenovationProject
- Purpose: 代表單一裝修專案與甘特圖生成上下文。
- Fields:
  - projectId (string, required)
  - name (string, required)
  - sizeRange (enum: `500_800_sqft`, required)
  - startDate (date string, required, default: `2026-06-01`)
  - totalCalendarDays (number, required, fixed: 45)
  - calendarMode (enum: `fixed_45`, `holiday_extend`, required)
  - holidays (date[], optional)
- Validation rules:
  - startDate 不可為空。
  - totalCalendarDays 必須為 45（標準版）。
  - calendarMode 必須二選一。

## 2. WorkItem
- Purpose: 甘特圖單一工序列（固定 15 列）。
- Fields:
  - itemCode (string, required)
  - sequence (number, required)
  - nameZhHk (string, required)
  - defaultDurationDays (number, required)
  - effectiveDurationDays (number, required)
  - startDayIndex (number, optional)
  - endDayIndex (number, optional)
  - applicability (enum: `applicable`, `not_applicable`, required)
  - status (enum: `not_started`, `in_progress`, `completed`, `delayed`, required)
  - dependencies (string[], optional)
  - conflictGroup (string[], optional)
- Validation rules:
  - sequence 必須 1..15 且唯一。
  - `not_applicable` 時 `effectiveDurationDays=0` 且日欄不得標記施工。
  - 木作工程與油漆工程不可在同一區域同日重疊。

## 3. DailyProgressCell
- Purpose: 每工序每天的顯示與狀態。
- Fields:
  - itemCode (string, required)
  - dayIndex (number, required, 1..45)
  - date (date string, required)
  - marker (enum: `filled`, `blank`, required)  # filled = 顯示「■」
  - isHoliday (boolean, required)
  - isWorkingDay (boolean, required)
  - note (string, optional)
- Validation rules:
  - `filled` 只能出現在 isWorkingDay=true。
  - holiday row 允許 `blank` 並保留 note。

## 4. CheckInRecord
- Purpose: 承建商每日打卡證據。
- Fields:
  - checkInId (string, required)
  - projectId (string, required)
  - itemCode (string, required)
  - progressPercent (number, required, 0..100)
  - mediaList (array, required, min length 1)
  - updatedAt (datetime string, required)
  - comment (string, optional)
- Validation rules:
  - progressPercent 必須介於 0 到 100。
  - mediaList 至少 1 份照片或影片。
  - updatedAt 必須存在且格式合法。

## 5. AcceptanceMilestone
- Purpose: 付款與驗收節點。
- Fields:
  - milestoneId (string, required)
  - projectId (string, required)
  - title (string, required)
  - linkedItemCodes (string[], required)
  - plannedDate (date string, required)
  - acceptedDate (date string, optional)
  - acceptanceStatus (enum: `pending`, `accepted`, `rejected`, required)
- Validation rules:
  - `accepted` 時 acceptedDate 必填。

## 6. PaymentPlan
- Purpose: 混合付款設定（預付款 + 里程碑尾款）。
- Fields:
  - paymentPlanId (string, required)
  - projectId (string, required)
  - depositPercent (number, required)
  - milestonePayments (array, required)
- milestonePayments item fields:
  - milestoneId (string, required)
  - amountPercent (number, required)
  - paymentStatus (enum: `unpaid`, `approved`, `paid`, required)
- Validation rules:
  - 每筆 milestone payment 必須綁定 milestoneId。
  - 全部分期比例與預付款比例總和應為 100%。

## 7. DelayEvent
- Purpose: 延誤報備與審批記錄。
- Fields:
  - delayEventId (string, required)
  - projectId (string, required)
  - itemCode (string, required)
  - reason (string, required)
  - reportedAt (datetime string, required)
  - approvalStatus (enum: `pending`, `approved`, `rejected`, required)
  - penaltyApplicable (boolean, required)
- Validation rules:
  - 超期未報備時，approvalStatus 不可為 approved。

## 8. AlertEvent
- Purpose: 平台自動停滯預警訊號。
- Fields:
  - alertId (string, required)
  - projectId (string, required)
  - itemCode (string, required)
  - alertType (enum: `overdue_3_days`, `no_checkin_3_days`, required)
  - triggeredAt (datetime string, required)
  - recipients (string[], required)
  - resolved (boolean, required)
- Validation rules:
  - `overdue_3_days` 與 `no_checkin_3_days` 可同時存在。

## State Transitions
- WorkItem.status:
  - not_started -> in_progress -> completed
  - in_progress -> delayed
  - delayed -> in_progress (報備核准後復工)
- AcceptanceMilestone.acceptanceStatus:
  - pending -> accepted
  - pending -> rejected
- Payment milestone status:
  - unpaid -> approved -> paid
