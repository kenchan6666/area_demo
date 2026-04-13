import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'
import type { NodeDetailWithMeta } from '../types/timelineNode'
import { NodeDetailPanel } from './NodeDetailPanel'

/** DOMRect snapshot taken at click time */
export interface CellRect {
  top: number
  bottom: number
  left: number
  right: number
  width: number
  height: number
}

interface NodeInlinePopupProps {
  node: NodeDetailWithMeta | null
  cellRect: CellRect
  loading?: boolean
  error?: string | null
  toggleLoading?: boolean
  uploadLoading?: boolean
  onClose: () => void
  onUpdatePrompt: (prompt: string | null) => Promise<void>
  onToggleComplete: () => Promise<void>
  onUploadPhoto: (file: File) => Promise<void>
  onDeletePhoto: (photoId: string) => Promise<void>
}

const POPUP_WIDTH = 400
const POPUP_MAX_HEIGHT = 560
const GAP = 10

function calcPosition(rect: CellRect) {
  const vw = window.innerWidth
  const vh = window.innerHeight

  // Prefer appearing to the RIGHT of the cell
  let left = rect.right + GAP
  let arrowSide: 'left' | 'right' = 'left'

  if (left + POPUP_WIDTH > vw - GAP) {
    // Not enough room on right → flip to left of cell
    left = rect.left - POPUP_WIDTH - GAP
    arrowSide = 'right'
  }

  // Vertical: align top of popup with the vertical center of the cell,
  // then clamp so it stays inside the viewport
  let top = rect.top + rect.height / 2 - 56 // offset so header aligns with cell
  top = Math.max(GAP, Math.min(top, vh - POPUP_MAX_HEIGHT - GAP))

  return { top, left, arrowSide }
}

export function NodeInlinePopup({
  node,
  cellRect,
  loading,
  error,
  toggleLoading,
  uploadLoading,
  onClose,
  onUpdatePrompt,
  onToggleComplete,
  onUploadPhoto,
  onDeletePhoto,
}: NodeInlinePopupProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const popupRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    // Delay so the triggering click itself doesn't immediately close the popup
    const id = setTimeout(() => document.addEventListener('mousedown', handleOutside), 0)
    return () => {
      clearTimeout(id)
      document.removeEventListener('mousedown', handleOutside)
    }
  }, [onClose])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  const { top, left, arrowSide } = calcPosition(cellRect)

  const popup = (
    <div
      ref={popupRef}
      className={`node-inline-popup node-inline-popup--arrow-${arrowSide}`}
      style={{ top, left }}
      role="dialog"
      aria-label={resolveMessage('progressNodeDetailTitle', locale, 'ui')}
    >
      {/* Side arrow pointing toward the clicked cell */}
      <div className="node-inline-popup__arrow" />

      <div className="node-inline-popup__header">
        <span className="node-inline-popup__title">
          {node?.itemNameZhHk ?? resolveMessage('progressNodeDetailTitle', locale, 'ui')}
        </span>
        <button
          type="button"
          className="node-inline-popup__close"
          onClick={onClose}
          aria-label={resolveMessage('progressNodeCloseBtn', locale, 'ui')}
        >
          ✕
        </button>
      </div>

      <div className="node-inline-popup__body">
        {loading && <p className="node-inline-popup__loading">{resolveMessage('progressNodeLoading', locale, 'ui')}</p>}
        {error && !loading && <p className="node-inline-popup__error">{error}</p>}
        {node && !loading && (
          <NodeDetailPanel
            node={node}
            onUpdate={() => {}}
            onUpdatePrompt={onUpdatePrompt}
            onToggleComplete={onToggleComplete}
            onUploadPhoto={onUploadPhoto}
            onDeletePhoto={onDeletePhoto}
            toggleLoading={toggleLoading}
            uploadLoading={uploadLoading}
            error={error}
          />
        )}
      </div>
    </div>
  )

  // Mount directly to <body> so no parent CSS (overflow, transform…) affects positioning
  return createPortal(popup, document.body)
}
