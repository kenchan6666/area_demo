# Quickstart - 香港家居裝修工程進度表（Frontend Mock Data）

## Purpose
在不依賴 backend 的情況下，於前端完成甘特圖頁面、排程規則、進度打卡與預警互動驗證。

## Prerequisites
- Node.js 20+
- npm 10+
- Repository cloned locally

## 1. Install and run frontend
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm install
npm run dev
```

Expected outcome:
- Vite 啟動成功。
- 可進入進度頁路由並看到 45 天甘特圖欄位。

## 2. Enable mock timeline data source
- 在 progress feature service 層使用 mock provider（例如 `mockProgressService`）作為預設資料來源。
- 確認模板標題顯示：`香港家居裝修工程進度表 (Hong Kong Home Renovation Progress Chart) - 平台標準版`。
- 確認固定 15 列工序已渲染。

## 3. Manual behavior checks
1. 開工日預設為 2026-06-01。
2. 工期模式可切換：固定 45 天 / 假期順延。
3. 工序日欄位以「■」顯示施工日，非施工日留白。
4. 不適用工序顯示 `不適用/N/A`，天數 0，日欄全留白。
5. 木作工程與油漆工程不可重疊顯示在同區域同日。
6. 每日打卡缺少百分比、影像或時間戳任一項時顯示驗證錯誤。
7. 觸發兩類預警：
   - 超期 3 天未說明
   - 連續 3 日曆天無有效打卡
8. 付款區塊顯示混合模式：預付款 + 里程碑尾款。

## 4. Automated checks
```bash
cd /Users/joeyip/Documents/Project/Virpluz/actionpro-p/Frontend
npm run lint
npm run test:unit
npm run test:integration
npm run build
```

## 5. Evidence checklist
- 甘特圖 45 欄位與 15 列固定工序截圖。
- 模式切換（固定 45 天 / 假期順延）前後對比。
- 打卡驗證失敗與成功案例。
- 兩類預警觸發截圖。
- 手機寬度下甘特圖可讀性截圖。

## 6. Implementation validation snapshot (2026-04-02)

- `npm run lint`: PASS（僅有既有 `react-hooks/exhaustive-deps` warning，無 error）
- `npm run test:unit`: PASS（72 passed）
- `npx vitest run tests/integration/progress`: PASS（4 passed）
- `npm run build`: PASS
- `npm run test:integration`: FAIL（既有 `tests/integration/contract-management/contract-signing-flow.test.tsx` 失敗，與 progress feature 無直接關聯）
