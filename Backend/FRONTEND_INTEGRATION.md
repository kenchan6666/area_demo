# Frontend Integration Guide

本文档说明前端如何调用当前 backend（unified 主路线）。

## 1. 基础配置

- 后端默认: `http://localhost:8000`
- Vite 代理建议:
  - 前端使用 `/api` 前缀
  - 由 `vite.config.ts` 代理到后端

## 2. Analyze 接口调用

### Axios 示例

```ts
import axios from "axios";

export async function analyzeFloorPlan(file: File, opts?: {
  device?: "cuda" | "cpu";
  mode?: "production" | "verify";
  totalArea?: number;
  unit?: "sqft" | "ping" | "m2";
}) {
  const form = new FormData();
  form.append("file", file);
  if (opts?.device) form.append("device", opts.device);
  if (opts?.mode) form.append("mode", opts.mode);
  if (opts?.totalArea != null && opts.totalArea > 0) {
    form.append("total_area", String(opts.totalArea));
  }
  if (opts?.unit) form.append("unit", opts.unit);

  const { data } = await axios.post("/api/analyze", form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 300000
  });
  return data;
}
```

### Fetch 示例

```ts
export async function analyzeWithFetch(file: File) {
  const form = new FormData();
  form.append("file", file);
  form.append("mode", "production");

  const resp = await fetch("/api/analyze", {
    method: "POST",
    body: form
  });
  if (!resp.ok) {
    const e = await resp.json().catch(() => ({}));
    throw new Error(e?.detail ?? `HTTP ${resp.status}`);
  }
  return resp.json();
}
```

## 3. 按分析 ID 查询

```ts
export async function fetchAnalysisById(id: string) {
  const resp = await fetch(`/api/analysis/${encodeURIComponent(id)}`);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.json();
}
```

## 4. 获取日志/记录目录

```ts
export async function fetchAnalysisConfig() {
  const resp = await fetch("/api/analysis/config");
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.json(); // { records_dir, logs_dir }
}
```

## 5. 常见返回与处理建议

- `400`: 上传格式或内容校验失败，提示用户重新选择文件
- `422`: 图像无法有效分割，提示“无法处理此图”
- `200`: 正常返回，建议使用 `analysis_id` 作为后续查询主键

