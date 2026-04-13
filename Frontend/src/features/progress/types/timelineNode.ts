export interface CompletionPhoto {
  photoId: string
  url: string
  uploadedAt: string
}

export interface TimelineNodeDetail {
  projectId: string
  itemCode: string
  date: string
  customPrompt: string | null
  isCompleted: boolean
  completedAt: string | null
  completionPhotos: CompletionPhoto[]
}

export interface NodeDetailWithMeta extends TimelineNodeDetail {
  itemNameZhHk: string
}

export interface UpdateNodeDetailRequest {
  customPrompt?: string | null
  isCompleted?: boolean
}

export interface UploadPhotoResponse {
  photoId: string
  url: string
  uploadedAt: string
}

export type NodeCompletionMap = Record<string, boolean>
