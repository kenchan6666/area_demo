import type { ProgressState } from '../types/domain'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'

export async function fetchProgressState(analysisId: string): Promise<ProgressState> {
  const response = await fetch(`${API_BASE}/api/progress/${analysisId}`)
  const payload = (await response.json().catch(() => ({}))) as ProgressState & { detail?: string }
  if (!response.ok) {
    throw new Error(payload.detail ?? `获取进度失败：HTTP ${response.status}`)
  }
  return payload
}

export async function fetchLatestProgressState(): Promise<ProgressState | null> {
  const response = await fetch(`${API_BASE}/api/progress/latest`)
  const payload = (await response.json().catch(() => null)) as (ProgressState & { detail?: string }) | null
  if (!response.ok) {
    throw new Error(payload && 'detail' in payload ? payload.detail ?? `获取最新进度失败：HTTP ${response.status}` : `获取最新进度失败：HTTP ${response.status}`)
  }
  return payload
}

export async function saveProgressState(payload: ProgressState): Promise<ProgressState> {
  const response = await fetch(`${API_BASE}/api/progress/${payload.analysis_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = (await response.json().catch(() => ({}))) as ProgressState & { detail?: string }
  if (!response.ok) {
    throw new Error(result.detail ?? `保存进度失败：HTTP ${response.status}`)
  }
  return result
}
