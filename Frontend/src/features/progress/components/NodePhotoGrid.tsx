import { useRef, useState } from 'react'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { CompletionPhoto } from '../types/timelineNode'

interface NodePhotoGridProps {
  photos: CompletionPhoto[]
  onUpload: (file: File) => Promise<void>
  onDelete: (photoId: string) => Promise<void>
  uploading?: boolean
}

const MAX_PHOTOS = 20

export function NodePhotoGrid({ photos, onUpload, onDelete, uploading }: NodePhotoGridProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const inputRef = useRef<HTMLInputElement>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    await onUpload(file)
  }

  const photoAlt = resolveMessage('progressPhotoTitle', locale, 'ui')
  const previewAlt = resolveMessage('progressPhotoPreviewAlt', locale, 'ui')

  return (
    <div className="photo-section">
      <h4 className="node-panel-section-title">{photoAlt}</h4>

      {photos.length === 0 && !uploading && (
        <p className="photo-empty">{resolveMessage('progressPhotoEmpty', locale, 'ui')}</p>
      )}

      {photos.length > 0 && (
        <div className="photo-grid">
          {photos.map((photo) => (
            <div key={photo.photoId} className="photo-thumb-wrap">
              <img
                src={photo.url}
                alt={photoAlt}
                className="photo-thumb"
                onClick={() => setPreviewUrl(photo.url)}
              />
              <button
                type="button"
                className="photo-thumb__delete"
                aria-label={resolveMessage('progressPhotoDelete', locale, 'ui')}
                onClick={() => onDelete(photo.photoId)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length < MAX_PHOTOS ? (
        <button
          type="button"
          className={`photo-upload-btn ${uploading ? 'photo-upload-btn--loading' : ''}`}
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {uploading
            ? resolveMessage('progressPhotoUploading', locale, 'ui')
            : resolveMessage('progressPhotoUpload', locale, 'ui')}
        </button>
      ) : (
        <p className="photo-limit-notice">
          {resolveMessage('progressPhotoLimitPrefix', locale, 'ui')}{MAX_PHOTOS}{resolveMessage('progressPhotoLimitSuffix', locale, 'ui')}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {previewUrl && (
        <div className="photo-fullscreen" onClick={() => setPreviewUrl(null)}>
          <img src={previewUrl} alt={previewAlt} className="photo-fullscreen__img" />
          <button type="button" className="photo-fullscreen__close" onClick={() => setPreviewUrl(null)}>
            ×
          </button>
        </div>
      )}
    </div>
  )
}
