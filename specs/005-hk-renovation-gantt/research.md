# Phase 0 Research - 香港家居裝修工程進度表（Frontend Mock Data）

## Decision 1: 前端先行，使用 feature-local mock service
- Decision: 在 `Frontend/src/features/progress` 內建立 mock timeline service，先不連接 backend。
- Rationale: 使用者已指定 frontend + mock data；可快速驗證甘特圖、預警與驗收流程。
- Alternatives considered: 直接串接 backend API；被拒絕，因為目前目標是前端規劃與互動驗證。

## Decision 2: 45 天總工期透過「非衝突工序可並行」達成
- Decision: 使用排程規則引擎將 15 工序維持固定順序，僅允許非衝突工序於不同區域並行。
- Rationale: 原始建議工期總和 50 天，需在 45 天內落地且不違反施工邏輯。
- Alternatives considered: 壓縮單項工序天數；被拒絕，會破壞香港施工合理性。

## Decision 3: 可選工序固定列顯示 N/A
- Decision: 固定輸出 15 列；不適用工序顯示 `不適用/N/A`、天數 0、日欄留白。
- Rationale: 維持模板一致性，利於平台匯入、歷史專案比較與報表統計。
- Alternatives considered: 直接刪除列；被拒絕，會造成匯入欄位不一致。

## Decision 4: 工期模式在專案建立時必選
- Decision: `calendarMode` 僅允許 `fixed_45` 或 `holiday_extend`，並作為所有排程與預警計算基準。
- Rationale: 已在澄清確立 C 選項，需避免圖表顯示與預警計算不一致。
- Alternatives considered: 全系統固定單一口徑；被拒絕，無法覆蓋不同合約情境。

## Decision 5: 停滯預警採雙軌規則
- Decision: 同時檢查 `超期 3 天無說明` 與 `連續 3 日曆天無有效打卡`。
- Rationale: 可同時捕捉排程偏移與現場停工風險。
- Alternatives considered: 僅保留超期規則；被拒絕，對早期停滯不敏感。

## Decision 6: 每日打卡最小資料集固定
- Decision: 每筆打卡需包含 `progressPercent`、`media>=1`、`updatedAt`。
- Rationale: 支持驗收、付款、爭議追溯與停滯判定。
- Alternatives considered: 僅填百分比；被拒絕，證據不足。

## Decision 7: 付款採混合模式資料結構
- Decision: 使用 `deposit` + `milestonePayments[]`，里程碑付款必須綁定驗收節點。
- Rationale: 符合已澄清的 C 選項（混合模式）與合約追溯需求。
- Alternatives considered: 固定日期付款；被拒絕，與工序驗收關聯太弱。

## Decision 8: 介面契約先以「Mock API Contract」定義
- Decision: 在 `contracts/` 先定義 request/response 形狀、欄位約束與範例。
- Rationale: 讓前端狀態與組件能在 backend 未就緒前穩定開發，後續可直接替換資料來源。
- Alternatives considered: 僅寫型別不寫契約；被拒絕，跨團隊對齊成本較高。
