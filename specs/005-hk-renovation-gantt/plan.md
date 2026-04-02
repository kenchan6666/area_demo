# Implementation Plan: 香港家居裝修工程進度表（前端 Mock Data 版）

**Branch**: `005-hk-renovation-gantt` | **Date**: 2026-04-02 | **Spec**: `/specs/005-hk-renovation-gantt/spec.md`
**Input**: Feature specification from `/specs/005-hk-renovation-gantt/spec.md`

**Note**: This plan is refreshed after constitution v4.0.0 alignment and reuses the existing Phase 0 and Phase 1 artifacts already generated for this feature.

## Summary

交付一個可在前端獨立運作的進度追蹤頁，使用 mock data 生成「45 天時間軸 + 15 項固定工序」甘特圖，支援：
- 專案建立時二選一工期模式（固定 45 天 / 假期順延）
- 每日打卡欄位驗證（完成百分比、影像、時間戳）
- 混合付款（預付款 + 里程碑尾款）可視化
- 雙軌預警（超期 3 天 + 連續 3 日曆天無有效打卡）

本階段不依賴 backend 連線，先以前端服務層 mock 契約驅動 UI、排程規則與互動流程驗證；後續再以同形契約切換實際資料來源。

## Technical Context

**Language/Version**: TypeScript 5.x + React 18.x  
**Primary Dependencies**: Vite、React Router、Vitest、既有前端日期處理函式庫  
**Storage**: N/A（本期以 in-memory mock state 為主）  
**Testing**: `npm run lint`、`npm run test:unit`、`npm run test:integration`、`npm run build`  
**Target Platform**: 現代桌面/手機瀏覽器（Frontend Vite app）
**Project Type**: Web application（frontend-only feature slice）  
**Performance Goals**: 45 欄位甘特圖首屏可互動時間 < 2.5s（本地 dev 模擬資料）  
**Constraints**: 固定 15 列工序；繁體中文標籤；手機可讀性；不接雲端付費 API；mock 契約需可替換為真實 API  
**Scale/Scope**: 單一進度頁 + mock timeline generator + 1 套標準模板

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Result | Notes |
|------|--------|-------|
| 产品流声明 | PASS | `renovation-portal` |
| backend 契约/域逻辑是否变更 | PASS | 本次不变更 backend 契约、持久化语义或核心域计算 |
| 架构边界与契约先行 | PASS | 契约文件位于 `specs/005-hk-renovation-gantt/contracts/progress-timeline-mock-contract.md` |
| 禁止未批准雲端付費依賴 | PASS | Mock data 本地生成，无外部付费服务 |
| frontend-first 例外治理 | PASS (Exception) | 依宪法 Principle III，本次屬前端 mock-first 原型；backend 行為不變，後續由 `tasks.md` 中的 T047-T050 完成契約與成功指標驗證 |
| 文档与证据同步 | PASS | 已生成 research/data-model/contracts/quickstart，tasks 含驗證與記錄任務 |

**Post-Design Re-check**: PASS。Phase 0 與 Phase 1 產物均符合 renovation-portal 產品流與 mock-contract 治理要求。

## Project Structure

### Documentation (this feature)

```text
specs/005-hk-renovation-gantt/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── README.md
│   └── progress-timeline-mock-contract.md
└── tasks.md
```

### Source Code (repository root)

```text
Frontend/
├── src/
│   ├── features/
│   │   └── progress/
│   │       ├── ProgressTrackingPage.tsx
│   │       ├── components/
│   │       ├── hooks/
│   │       ├── services/
│   │       ├── constants/
│   │       ├── utils/
│   │       └── types/
│   ├── routes/
│   ├── services/
│   └── types/
└── tests/
    ├── unit/
    └── integration/
```

**Structure Decision**: 採用既有 `Frontend/src/features/progress` feature-first 結構；mock 資料、排程邏輯與畫面元件同 feature 內聚，避免污染全域 service。

## Phase 0 Findings (Research)

已於 `research.md` 收斂以下核心決策：

1. 45 天總工期透過「非衝突工序可並行」達成，而非壓縮單項工期。
2. 可選工序固定列顯示 `不適用/N/A`，保留匯入與比較一致性。
3. `calendarMode` 僅允許 `fixed_45` 與 `holiday_extend`，並作為排程與預警統一基準。
4. 停滯預警採雙軌規則：超期 3 天與 3 日曆天無有效打卡。
5. 前端先以 mock contract 驅動 UI，後續可平滑切換到真實 API。

## Phase 1 Design Artifacts

已完成：

1. `data-model.md`：定義 `RenovationProject`、`WorkItem`、`DailyProgressCell`、`CheckInRecord`、`AcceptanceMilestone`、`PaymentPlan`、`DelayEvent`、`AlertEvent`。
2. `contracts/progress-timeline-mock-contract.md`：定義 timeline generation、daily check-in、alert evaluation、acceptance/payment summary 契約。
3. `quickstart.md`：提供 mock data 模式下的手動驗證與前端檢查流程。

## Implementation Readiness

此 feature 的實作順序應為：

1. 先完成 progress feature 的型別、規則引擎與 mock service。
2. 再完成 US1 的甘特圖生成與 45 天欄位渲染。
3. 其後補上 US2 的打卡 / 驗收 / 付款視圖。
4. 最後完成 US3 的雙軌預警與延誤治理流程。

實際 task breakdown 已存在於 `specs/005-hk-renovation-gantt/tasks.md`。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Frontend-first implementation (mock only) | 使用者明確要求先做前端 mock data 版以驗證進度與時間軸互動 | 先做 backend 會增加實作成本，且在需求已明確前會降低迭代速度 |
