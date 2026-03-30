# Floor Plan Area Analyzer - Backend

FastAPI + 5-step pipeline for floor plan area analysis.

## Setup

```bash
poetry install
poetry run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## LLM 後處理（可選）

可透過 LLM 校正房間名稱以提升準確度。任選其一：

- **OpenAI**：設定 `OPENAI_API_KEY`，預設使用 `gpt-4o-mini`
- **Ollama 本機**：執行 `ollama run llama3.2`，或設定 `OLLAMA_BASE_URL`（預設 `http://localhost:11434`）

設定 `DISABLE_LLM_REFINE=1` 可停用。未設定任一 LLM 時會略過此步驟。

## Tests

```bash
poetry run pytest tests/ -v
```

## Budget Estimate API

新增预算估算端点：

- `GET /api/budget/defaults`：获取默认房间别名、单价和工程拆分规则
- `POST /api/budget/estimate`：输入房间面积数据并返回房间金额、工程拆分、总价、偏离提示

最小请求示例：

```json
{
  "analysis_id": "demo-1",
  "level": "medium",
  "currency": "HKD",
  "reference_mode": "unit_cost_table",
  "rooms": [
    { "room_id": "r1", "name": "厨房", "area": { "value": 40, "unit": "sqft" } }
  ],
  "alias_map": [],
  "unit_cost_rules": [],
  "work_breakdown_rules": [],
  "actual_quotes": []
}
```
