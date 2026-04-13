import { useState } from 'react'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { NodeDetailWithMeta } from '../types/timelineNode'
import { buildDefaultPrompt } from '../services/timelineNodeService'
import { NodeStatusToggle } from './NodeStatusToggle'
import { NodePhotoGrid } from './NodePhotoGrid'

interface NodeDetailPanelProps {
  node: NodeDetailWithMeta
  onUpdate: (patch: Partial<NodeDetailWithMeta>) => void
  onUpdatePrompt: (prompt: string | null) => Promise<void>
  onToggleComplete: () => Promise<void>
  onUploadPhoto: (file: File) => Promise<void>
  onDeletePhoto: (photoId: string) => Promise<void>
  toggleLoading?: boolean
  uploadLoading?: boolean
  error?: string | null
}

export function NodeDetailPanel({
  node,
  onUpdatePrompt,
  onToggleComplete,
  onUploadPhoto,
  onDeletePhoto,
  toggleLoading,
  uploadLoading,
  error,
}: NodeDetailPanelProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [isEditingPrompt, setIsEditingPrompt] = useState(false)
  const [promptDraft, setPromptDraft] = useState('')
  const [savingPrompt, setSavingPrompt] = useState(false)

  const displayPrompt = node.customPrompt ?? buildDefaultPrompt(node.itemNameZhHk)

  const handleStartEdit = () => {
    setPromptDraft(node.customPrompt ?? buildDefaultPrompt(node.itemNameZhHk))
    setIsEditingPrompt(true)
  }

  const handleSavePrompt = async () => {
    setSavingPrompt(true)
    try {
      const trimmed = promptDraft.trim()
      await onUpdatePrompt(trimmed.length > 0 ? trimmed : null)
      setIsEditingPrompt(false)
    } finally {
      setSavingPrompt(false)
    }
  }

  const handleCancelEdit = () => {
    setIsEditingPrompt(false)
  }

  return (
    <div className="node-detail-panel">
      <div className="node-panel-header">
        <span className="node-panel-item-name">{node.itemNameZhHk}</span>
        <span className="node-panel-date">{node.date}</span>
      </div>

      {error && <p className="node-panel-error">{error}</p>}

      <section className="node-panel-section">
        <h4 className="node-panel-section-title">{resolveMessage('progressNodeTaskHint', locale, 'ui')}</h4>
        {isEditingPrompt ? (
          <div className="prompt-edit-wrap">
            <textarea
              className="prompt-edit-textarea"
              value={promptDraft}
              onChange={(e) => setPromptDraft(e.target.value)}
              maxLength={200}
              rows={3}
              autoFocus
            />
            <div className="prompt-actions">
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={handleSavePrompt}
                disabled={savingPrompt}
              >
                {savingPrompt
                  ? resolveMessage('progressNodeSaving', locale, 'ui')
                  : resolveMessage('progressNodeSave', locale, 'ui')}
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={handleCancelEdit}
                disabled={savingPrompt}
              >
                {resolveMessage('progressNodeCancel', locale, 'ui')}
              </button>
            </div>
          </div>
        ) : (
          <div className="prompt-display" onClick={handleStartEdit} title={resolveMessage('progressNodeEditTitle', locale, 'ui')}>
            <span>{displayPrompt}</span>
            <span className="prompt-edit-hint">✏️</span>
          </div>
        )}
      </section>

      <section className="node-panel-section">
        <NodeStatusToggle
          isCompleted={node.isCompleted}
          completedAt={node.completedAt}
          onToggle={onToggleComplete}
          loading={toggleLoading}
        />
      </section>

      <section className="node-panel-section">
        <NodePhotoGrid
          photos={node.completionPhotos}
          onUpload={onUploadPhoto}
          onDelete={onDeletePhoto}
          uploading={uploadLoading}
        />
      </section>
    </div>
  )
}
