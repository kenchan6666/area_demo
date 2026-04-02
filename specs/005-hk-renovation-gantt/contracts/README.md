# Contracts - 005 香港家居裝修工程進度表（Mock Data）

本目錄定義前端 mock 階段的資料契約，目的是在 backend 未接入前先穩定 UI 行為與測試。

## Files
- `progress-timeline-mock-contract.md`: 時間軸生成、每日打卡、預警、驗收付款資料契約。

## Contract Policy
- 欄位命名與型別應盡量接近未來 API 形狀，避免後續大規模改動。
- 若 mock 契約調整，需同步更新 `data-model.md` 與對應測試。
