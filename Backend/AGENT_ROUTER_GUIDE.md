# Backend Router Guide (for Agent/WebApp Integration)

本文档面向需要接入本后端的 Agent 或 WebApp，描述当前**统一主流程**可用接口。

## Base Info

- Base URL: `http://<host>:8000`
- API 前缀: ` /api`
- 当前仅保留 unified 路线，不含 demo_mode 和 legacy 路线

## 1) POST `/api/analyze`

上传平面图并执行分析（主入口）。

### Request

- Content-Type: `multipart/form-data`
- 字段:
  - `file` (required): 上传文件，支持 png/jpg/jpeg/pdf
  - `device` (optional): `cuda` 或 `cpu`
  - `mode` (optional): `production` 或 `verify`，默认 `production`
  - `total_area` (optional): 总面积数值（production 下用于按比例分配）
  - `unit` (optional): `sqft` / `ping` / `m2`，默认 `sqft`

### Behavior

- `mode=production`
  - 返回房间列表、面积、overlay 等完整结果
  - 若无法有效分割：`422`
- `mode=verify`
  - 返回分割验证结果（不做完整面积分配）
  - 若无法有效分割：`422`

### Key Response Fields

- `analysis_id`: 本次分析 ID（可用于查询）
- `rooms`: 房间数组
- `mask_base64`: 主体边界 overlay
- `segmentation_mask_base64`: 分割填充 overlay
- `scale_factor`, `scale_missing`, `area_reliable`
- `mode`: `production` 或 `verify`
- `ocr_detected_labels`: OCR 检测到标签列表

### Error Codes

- `400`: 文件或输入校验失败
- `422`: 主流程无法处理该图

## 2) GET `/api/analysis/{analysis_id}`

按分析 ID 查询持久化结果。

### Response

- `200`: 返回完整分析结果 JSON
- `404`: 记录不存在或已过期

## 3) GET `/api/analysis/config`

返回后端记录目录，便于调试和运维查看。

### Response

- `records_dir`
- `logs_dir`

## 4) GET `/api/models`

返回当前可用流程模型信息（仅 unified）。

### Response Example

```json
{
  "pipeline": [
    { "id": "unified_main", "label": "Unified Main Pipeline", "legacy": false }
  ]
}
```

## 5) GET `/health`

健康检查接口。

### Response

```json
{"status":"ok"}
```

## Frontend 接入写法（推荐）

下面给一套最小可用的前端调用方式（TypeScript + fetch），可直接放在 WebApp 的 API 层。

### 1) 统一请求基址

```ts
// src/api/http.ts
export const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";
```

### 2) 调用 `/api/analyze`（上传主入口）

```ts
// src/api/analyze.ts
export type AnalyzeMode = "production" | "verify";
export type AreaUnit = "sqft" | "ping" | "m2";

export async function analyzeFloorPlan(params: {
  file: File;
  mode?: AnalyzeMode;
  device?: "cpu" | "cuda";
  totalArea?: number;
  unit?: AreaUnit;
}) {
  const fd = new FormData();
  fd.append("file", params.file);
  if (params.mode) fd.append("mode", params.mode);
  if (params.device) fd.append("device", params.device);
  if (typeof params.totalArea === "number") fd.append("total_area", String(params.totalArea));
  if (params.unit) fd.append("unit", params.unit);

  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    body: fd,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.detail ?? `analyze failed: ${res.status}`);
  }
  return data;
}
```

### 3) 查询 `/api/analysis/{analysis_id}`（可选）

```ts
// src/api/analysis.ts
export async function getAnalysisById(analysisId: string) {
  const res = await fetch(`${API_BASE}/api/analysis/${analysisId}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.detail ?? `query failed: ${res.status}`);
  return data;
}
```

### 4) 典型页面调用

```ts
const result = await analyzeFloorPlan({
  file,
  mode: "production",
  unit: "sqft",
  totalArea: 1200,
});

// 常用字段
const rooms = result.rooms ?? [];
const overlayMain = result.mask_base64;                // 主体边界图
const overlaySeg = result.segmentation_mask_base64;    // 分割填充图
const labels = result.ocr_detected_labels ?? [];       // OCR 标签列表
```

### 5) 错误处理建议

- `400`：前端提示“文件格式/参数错误”，引导用户重新上传
- `422`：前端提示“该图暂时无法处理”，可建议换更清晰图或切到 `verify` 看分割结果
- 请求超时：前端应提供取消按钮与重试按钮

### 6) 环境变量建议

- `VITE_API_BASE=http://<backend-host>:8000`
- 本地开发注意后端 CORS 白名单，确保前端域名在允许范围内

## Runtime Notes

- 分析日志会写入 `records_dir/logs/<analysis_id>.json`
- 结果会写入 `records_dir/<analysis_id>.json`
- 建议在生产环境显式设置:
  - `LOG_LEVEL=INFO`
  - `USE_PRODUCTION_SEGMENTATION_REFACTOR=true`

