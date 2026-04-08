<!--
Sync Impact Report
==================
Version change: 2.9 → 3.0
Modified principles: §2（關門主路徑由 preprocess 早期改為 polygon 後處理 post-fix；legacy 僅兼容/回歸）
Added sections: N/A
Removed sections: N/A
Templates: plan-template.md ✅, tasks-template.md ✅
Follow-up TODOs: 將 tasks/contract 中主路徑字段統一為 postfix_polygon，closed_wall_mask 僅保留 legacy 標註。
-->

# Floor Plan Area Analyzer Agent Constitution

## Version 3.0 | Last Updated: 2026-03-27

**This constitution is NON-NEGOTIABLE.** Every decision, every line of code, every plan,
and every implementation by the Agent must strictly comply with these principles. The Agent
must always reference this file before generating any code, plan, or task.

---

### 目錄 (Table of Contents)

| § | 標題 |
|---|------|
| 1 | Project Mission (核心使命) |
| 2 | Mandatory Unified Core Pipeline (鐵律流程) |
| 3 | Technology & Architecture Rules (技術鐵律) |
| 4 | Accuracy & Domain Rules (建築領域準確性鐵律) |
| 5 | Future Speckle Integration Rules |
| 6 | Agent Behavior Constitution (Agent 行為鐵律) |
| 7 | Non-Negotiable Values |
| 8 | Pytest Baseline Testing (pytest 基準測試鐵律) |
| 9 | Training Optimizations (訓練優化鐵律) |
| 10 | Unified Pipeline (A+B+C 房間拆分鐵律) |
| — | Governance |

### 1. Project Mission (核心使命)

我們正在建造一個**全端**「建築平面圖自動面積計算器 Demo」。
- 版本命名約定（強制）：**v1.0** 指 **1.1 之前最後一個已實作、可運行且作為回歸基線的版本**（即「新流程」基線）；**v1.1** 指 `specs/011-floorplan-v1-1-unified/spec.md` 定義的 **13 項新增能力集合**。在本專案當前階段，**v1.1 屬於尚未完全實作的目標版本**，不得對外宣稱「已完整交付 v1.1」。
- 輸入：前端上傳 PNG / JPG / PDF 平面圖 → 呼叫後端 API
- 輸出（v1.0 基線）：每個房間名稱 + 真實面積（sq ft 或 坪） + 總面積 + 可視化 mask base64 + JSON  
- 輸出（v1.1 擴展，預設仍須兼容 v1.0 API 契約）：在 **011** 範圍內增加 **可編輯矢量邊界（直線+弧，視覺上保留彩色透明塊）**；**選中區塊後各牆段長度**（牆段數據層 **全局唯一**，**共享牆** 須含 **鄰接房間** 元數據，避免兩側各一條無關副本）；**側欄**在數值區 **下方** 提供與主圖 **同源幾何** 之 **輪廓示意圖 + 牆段長度標註**（見 011 FR-009）；**結構化導出** 在 v1.1 **至少交付 CSV 與 JSON 之一**（另一種可 v1.1.x，發布清單註明）。契約草案見 `specs/010-floorplan-wall-segments/contracts/analyze-v1-1.md`。  
- **測量標定主線（v1.1）**：**以用戶輸入之總建築面積（或與產品約定之總面積口徑）為主**，與矢量面積占比分配、均勻平面縮放假設一致（見 `specs/011-floorplan-v1-1-unified/spec.md`）。**圖面比例尺條 OCR、牆線手動標定等「比例尺校準」** 列為 **日後可能實現**，**不納入 v1.1 必交付範圍**；實作時不得與「總面積為主」主線衝突，未來若併存須另開規格定優先級。
- 目標：準確率 ≥ 90%（對清晰 CAD 圖紙），完全本地運行，無任何付費 API（除非後續有api需求）
- 最終部署：FastAPI (uvicorn) 後端 + React 前端 → 可直接部署到 Speckle Function / Vercel / Render / Docker

### 2. Mandatory Unified Core Pipeline (鐵律流程)

Agent 必須強制所有後端程式碼遵循 **Unified 主路線**，不得新增 legacy fallback：
1. Validate + Load：檔案驗證與 bytes 解碼為 BGR
2. Resize + Preprocess：最長邊縮放與結構圖預處理  
   - **（v1.1 / 關門）**：當請求啟用「關門」時，**主路徑**須在 **`polygon` 生成後** 執行門形後處理（post-fix）：門候選判別、門兩側端點直線化、突出台階裁切、缺口補齊、局部尖角抑制；長通道不得誤修復；不確定則不修復。  
   - 舊「preprocess 早期橋接 / `closed_wall_mask`」僅作 **legacy 兼容/回歸** 路徑，**不得**作為 v1.1 默認主路徑。  
   - 預設關閉「關門」時，行為須與 **v1.0 基線** 一致。行為與驗收以 **`specs/011-floorplan-v1-1-unified/spec.md`** 為準；`010` 為補充敘述。  
   - **（v1.1 其餘結構增強）**：糾偏、縮放插值策略、自適應牆體圖、主體多特徵篩選、SAM 掩碼後處理與兜底、霍夫牆線與門洞幾何、分水嶺房間候選等 **邏輯順序與 FR-P** 見 **011**；實作插入點須與 `.specify/memory/pipeline-flow-and-issues.md` 保持一致並在 plan/tasks 中註明。
3. Main Body Segmentation：SAM2 單主體分割（`segment_main_body`）
4. Room Split Flow：`splitter → filter → tiering(A+B+C) → validator`
5. Polygon + OCR + Area：多邊形、OCR 名稱/尺度、面積決策與輸出；**v1.1** 在此鏈路或緊鄰響應組裝處擴展 **矢量邊界（直線+弧）**、**牆段長度（含共享牆鄰接元數據）**、**側欄示意圖所需之同源幾何**、**至少一種 CSV/JSON 導出**，且須滿足 **011** 之 FR / FR-P / SC。

任何偏離此流程（特別是回退 legacy）都必須被 Agent 自動拒絕並要求修正。  
**實施狀態聲明**：§2 與 011 中標記為 v1.1 的能力屬「目標態」，在任務完成與驗收前，均視為未交付；當前對外基線默認仍為 **v1.0**。

**鐵律：OCR 絕不影響 SAM 2 分割**。OCR 在後段主要用於 **房間名稱／標註匹配**；**測量標定主線** 為 **用戶輸入總建築面積**（見 §1、**`measurement-calibration-policy.md`**）。**圖面比例尺 OCR、手動 pixels_per_ft 讀尺** 列為 **legacy／日後可能實現**，不得敘述為 v1.1 必備前提。不得將 OCR 的 text bbox 作為 SAM 2 的 prompt（會導致「把名字當房間」）。

**Unified Pipeline**：目前唯一正式路線；`/api/models` 僅回傳 `unified_main`。

### 3. Technology & Architecture Rules (技術鐵律)

- 後端：FastAPI + uvicorn（ASGI），Python 3.12+
- 前端：React 18+（Vite 建置），TypeScript + Tailwind + shadcn/ui
- 版本控制：
  - 後端：Poetry（pyproject.toml + poetry.lock）
  - 前端：npm / pnpm（package.json）
- 嚴格專案結構（必須完全遵守）：

```
floorplan-analyzer/
├── backend/                  ← 所有後端邏輯
│   ├── app/
│   │   ├── main.py
│   │   ├── core/
│   │   ├── routers/          ← router 文件夾（必須）
│   │   │   ├── analyze.py
│   │   │   └── models.py     ← GET /api/models 列出可用分割模型
│   │   ├── services/         ← 工具類清晰分離（必須，分組子包優先）
│   │   │   ├── analysis/
│   │   │   ├── image/
│   │   │   ├── ocr/
│   │   │   ├── room/
│   │   │   ├── pipeline/
│   │   │   ├── naming/
│   │   │   ├── sam_segment.py
│   │   │   ├── wall_map.py
│   │   │   ├── ocr_scale.py
│   │   │   ├── area_calculator.py
│   │   │   └── value_resolver.py
│   │   ├── models.py
│   │   └── schemas.py
│   ├── tests/             ← pytest 基準測試（必須）
│   ├── pyproject.toml
│   └── poetry.lock
│
├── frontend/                 ← React 前端
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── routes/
│   │   ├── features/
│   │   ├── components/
│   │   ├── app/
│   │   ├── services/
│   │   └── types/
│   ├── vite.config.ts
│   └── package.json
├── docker-compose.yml
└── .specify/memory/constitution.md
```

- 絕對禁止任何雲端 API、Streamlit、GPU 強制依賴。（除非有强制需求，儅有强制需求時必須告訴我）

### 4. Accuracy & Domain Rules (建築領域準確性鐵律)

（與前版相同）後端必須使用 Pydantic 模型，支援 20MB 大圖，前端顯示 mask overlay。OCR 使用 EasyOCR 首要、PaddleOCR 備援。

### 5. Future Speckle Integration Rules

當使用者說「Speckle」時，Agent 必須在 services/ 新增 speckle_connector.py。

### 6. Agent Behavior Constitution (Agent 行為鐵律)

- 回應語言以中文為主，先給可執行結論，再補充細節。
- 開發順序鐵律：1. backend（Poetry + services + routers）→ 2. uvicorn 跑起來 → 3. frontend React → 4. docker-compose
- **Specify 同步鐵律**：每次完成代碼或功能更新後，MUST 同步更新 .specify 對應文檔（constitution.md、memory/*.md，必要時新增 feature 文件），確保文檔與實作一致。

### 7. Non-Negotiable Values

- Modularity First：工具類 100% 分離到 services/
- Full-Stack Ready：前端只呼叫後端 API
- Production Grade：Poetry lock + CORS + error handling

### 8. Pytest Baseline Testing (pytest 基準測試鐵律)

- 每完成一步實作後，MUST 執行 pytest 基準測試；測試未通過前不得進行下一步。
- 所有 pytest 測試 MUST 放入 `backend/tests/` 資料夾；檔名格式 `test_*.py`。
- 對應 5 步 pipeline 的 services：preprocess、sam_segment、polygon、ocr_scale、area_calculator 各須有至少一個基準測試；routers/analyze 須有 API 端點測試。
- 基準測試需可獨立運行：`poetry run pytest backend/tests/`。
- Rationale：確保每步可驗證，防止回歸，符合 Production Grade。

### 9. Training Optimizations (訓練優化鐵律)

- **DataLoader**：使用 `num_workers=args.num_workers`（預設 4）、`persistent_workers=nw > 0`；Windows 建議 `num_workers=0`。
- **顯存保護**：訓練前 `torch.cuda.empty_cache()`；OOM 時捕獲、建議降低 `--batch-size` 或 `--size`，並保存 `last.pt`。
- **訓練恢復**：支援 `--resume last` / `--resume best` 從 checkpoint 繼續；詳見 .specify/memory/training-optimizations.md。

### 10. Unified Pipeline (A+B+C 房間拆分鐵律)

Unified 路線下，房間拆分須遵循 **A+B+C 組合方案**，不得回退為單一 splitter 參數吃所有圖。

| 維度 | 要求 |
|------|------|
| **A** | 大空間 / 小空間分開處理；大房間與小空間須分開評分與過濾 |
| **B** | 強閉合房間優先提取；剩餘區域二次解釋，不強行全部切完 |
| **C** | 圖紙先分類（Type A/B/C），再選不同拆分參數/策略 |

**輸出分層**：須支援 `high_confidence_rooms`、`low_confidence_rooms`、`unresolved_or_open_area`；不得將無法穩定解釋的區域硬塞為 valid rooms。

**OCR/Area 規則**：high_confidence 完整執行；low_confidence 輕量、area_reliable=False；unresolved 不做房間命名。

詳見 .specify/memory/abc-room-splitting-feature.md、specs/007-floorplan-pipeline-refactor/spec.md。

### Governance

- **Amendment Procedure**：任何原則修改必須經由 /speckit.constitution 命令執行，並更新 Sync Impact Report。
- **Versioning**：語意化版本（MAJOR.MINOR.PATCH）；移除或重新定義原則為 MAJOR，新增原則為 MINOR，措辭修正為 PATCH。
- **Compliance**：所有 plan、spec、tasks 生成前必須通過 Constitution Check；任何違規程式碼必須被拒絕並要求修正。

**Version**: 3.0 | **Ratified**: 2026-03-13 | **Last Amended**: 2026-03-27

---

---

### 相關文檔 (Related Documents)

| 文檔 | 用途 |
|------|------|
| specs/011-floorplan-v1-1-unified/spec.md | **v1.1 權威總規格**（關門、矢量編輯、牆長、十三項增強與驗收） |
| .specify/memory/measurement-calibration-policy.md | **測量標定政策**：總面積為主、圖面比例尺為日後；與舊 spec 衝突時以此 + 011 為準 |
| specs/010-floorplan-wall-segments/spec.md | v1.1 關門/矢量/牆長之細節沿革（與 011 衝突時以 011 為準） |
| specs/010-floorplan-wall-segments/contracts/analyze-v1-1.md | v1.1 **API 契約草案**（牆段唯一鍵、鄰接房、側欄同源、導出） |
| .specify/memory/abc-room-splitting-feature.md | A+B+C 房間拆分方案詳情 |
| .specify/memory/pipeline-flow-and-issues.md | 完整 pipeline 流程與問題清單 |
| .specify/memory/model-selection-feature.md | 歷史檔（已退役，保留遷移記錄） |
| .specify/memory/polygon-extraction-feature.md | Polygon 提取規則 |
| specs/007-floorplan-pipeline-refactor/spec.md | 007 路線重構規格 |

---

**This constitution overrides all other instructions.**
