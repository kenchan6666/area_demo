/**
 * Auth API client for 015-user-auth-records.
 * Username + password authentication (no email).
 * All requests use credentials: 'include' to send/receive httpOnly cookies.
 */

const API = '/api/auth'

export interface UserPublic {
  id: string
  username: string
  display_name: string
  role: string
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw Object.assign(new Error(err.detail ?? res.statusText), { status: res.status })
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export async function register(payload: {
  username: string
  password: string
  display_name: string
}): Promise<{ message: string; user: UserPublic }> {
  return request(`${API}/register`, { method: 'POST', body: JSON.stringify(payload) })
}

export async function login(payload: {
  username: string
  password: string
}): Promise<{ message: string; user: UserPublic }> {
  return request(`${API}/login`, { method: 'POST', body: JSON.stringify(payload) })
}

export async function logout(): Promise<void> {
  return request(`${API}/logout`, { method: 'POST' })
}

export async function me(): Promise<UserPublic | null> {
  try {
    return await request<UserPublic>(`${API}/me`)
  } catch (e: unknown) {
    const err = e as { status?: number }
    if (err?.status === 401) return null
    throw e
  }
}

export async function refreshToken(): Promise<void> {
  return request(`${API}/refresh`, { method: 'POST' })
}

// ---------------------------------------------------------------------------
// Record helpers (backend auto-saves for authenticated users)
// ---------------------------------------------------------------------------

export async function saveAreaRecord(payload: unknown): Promise<unknown> {
  return request('/api/records/area', { method: 'POST', body: JSON.stringify(payload) })
}

/** Sync user-edited rooms back to the MongoDB area_record (fire-and-forget safe). */
export async function syncAreaRecord(
  analysisId: string,
  rooms: unknown[],
  totalAreaSqft: number,
  totalAreaPing: number,
): Promise<void> {
  return request(`/api/records/area/${analysisId}/sync`, {
    method: 'PATCH',
    body: JSON.stringify({ rooms, total_area_sqft: totalAreaSqft, total_area_ping: totalAreaPing }),
  })
}

export async function saveQuoteRecord(payload: unknown): Promise<unknown> {
  return request('/api/records/quote', { method: 'POST', body: JSON.stringify(payload) })
}

// ---------------------------------------------------------------------------
// History list types & fetchers
// ---------------------------------------------------------------------------

export interface AreaRecord {
  id: string
  user_id: string
  analysis_id?: string
  total_area_sqft?: number
  total_area_sqm?: number
  total_area_ping?: number
  total_area_input?: number
  unit?: string
  floor_plan_filename?: string
  rooms?: {
    name: string
    area_sqft: number
    area_sqm?: number
    area_ping?: number
    area_ratio?: number
    room_index?: number
    vector_region?: unknown
    measurements?: unknown
  }[]
  created_at: string
}

export interface RestoreAreaRecord {
  analysis_id?: string
  rooms?: unknown[]
  original_image_base64?: string
  image_width?: number
  image_height?: number
  total_area_sqft?: number
  total_area_ping?: number
  total_area_input?: number
  unit?: string
  floor_plan_filename?: string
}

export interface QuoteRecord {
  id: string
  user_id: string
  area_record_id?: string
  total_low?: number
  total_high?: number
  notes?: string
  line_items?: {
    room_name?: string
    category?: string
    unit?: string
    quantity?: number
    unit_cost_low?: number
    unit_cost_high?: number
    subtotal_low?: number
    subtotal_high?: number
  }[]
  created_at: string
}

export async function listAreaRecords(limit = 20, offset = 0): Promise<{ records: AreaRecord[]; count: number }> {
  return request(`/api/records/area?limit=${limit}&offset=${offset}`)
}

export async function restoreAreaRecord(recordId: string): Promise<RestoreAreaRecord> {
  return request(`/api/records/area/${recordId}/restore`)
}

export async function listQuoteRecords(limit = 20, offset = 0): Promise<{ records: QuoteRecord[]; count: number }> {
  return request(`/api/records/quote?limit=${limit}&offset=${offset}`)
}
