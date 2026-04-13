import type {
  CompletionPhoto,
  NodeDetailWithMeta,
  TimelineNodeDetail,
  UpdateNodeDetailRequest,
  UploadPhotoResponse,
} from '../types/timelineNode'

const BASE = '/api/timeline/nodes'

function toDetail(raw: Record<string, unknown>): TimelineNodeDetail {
  const photos = (raw.completion_photos as Record<string, unknown>[] | undefined) ?? []
  return {
    projectId: raw.project_id as string,
    itemCode: raw.item_code as string,
    date: raw.date as string,
    customPrompt: (raw.custom_prompt as string | null) ?? null,
    isCompleted: (raw.is_completed as boolean) ?? false,
    completedAt: (raw.completed_at as string | null) ?? null,
    completionPhotos: photos.map((p) => ({
      photoId: p.photo_id as string,
      url: p.url as string,
      uploadedAt: p.uploaded_at as string,
    })) as CompletionPhoto[],
  }
}

export async function getNodeDetail(
  projectId: string,
  itemCode: string,
  date: string,
): Promise<TimelineNodeDetail> {
  const res = await fetch(`${BASE}/${projectId}/${itemCode}/${date}`, {
    credentials: 'include',
  })
  if (!res.ok) throw new Error(`getNodeDetail failed: ${res.status}`)
  return toDetail(await res.json())
}

export async function listProjectNodes(
  projectId: string,
  dateFrom?: string,
  dateTo?: string,
): Promise<TimelineNodeDetail[]> {
  const params = new URLSearchParams()
  if (dateFrom) params.set('date_from', dateFrom)
  if (dateTo) params.set('date_to', dateTo)
  const query = params.toString() ? `?${params}` : ''
  const res = await fetch(`${BASE}/${projectId}${query}`, {
    credentials: 'include',
  })
  if (!res.ok) throw new Error(`listProjectNodes failed: ${res.status}`)
  const data = await res.json()
  return (data.nodes as Record<string, unknown>[]).map(toDetail)
}

export async function updateNodeDetail(
  projectId: string,
  itemCode: string,
  date: string,
  payload: UpdateNodeDetailRequest,
): Promise<TimelineNodeDetail> {
  const body: Record<string, unknown> = {}
  if ('customPrompt' in payload) body.custom_prompt = payload.customPrompt ?? null
  if ('isCompleted' in payload) body.is_completed = payload.isCompleted
  const res = await fetch(`${BASE}/${projectId}/${itemCode}/${date}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`updateNodeDetail failed: ${res.status}`)
  return toDetail(await res.json())
}

export async function uploadPhoto(
  projectId: string,
  itemCode: string,
  date: string,
  file: File,
): Promise<UploadPhotoResponse> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/${projectId}/${itemCode}/${date}/photos`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  })
  if (!res.ok) throw new Error(`uploadPhoto failed: ${res.status}`)
  const data = await res.json()
  return {
    photoId: data.photo_id as string,
    url: data.url as string,
    uploadedAt: data.uploaded_at as string,
  }
}

export async function deletePhoto(
  projectId: string,
  itemCode: string,
  date: string,
  photoId: string,
): Promise<void> {
  const res = await fetch(`${BASE}/${projectId}/${itemCode}/${date}/photos/${photoId}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  if (!res.ok && res.status !== 404) throw new Error(`deletePhoto failed: ${res.status}`)
}

export function buildDefaultPrompt(itemNameZhHk: string): string {
  return `請完成 ${itemNameZhHk} 工程`
}

export function withMeta(
  detail: TimelineNodeDetail,
  itemNameZhHk: string,
): NodeDetailWithMeta {
  return { ...detail, itemNameZhHk }
}
