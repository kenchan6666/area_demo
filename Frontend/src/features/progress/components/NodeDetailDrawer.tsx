import { useEffect } from 'react'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

interface NodeDetailDrawerProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
}

export function NodeDetailDrawer({ isOpen, onClose, title, children }: NodeDetailDrawerProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  const defaultTitle = resolveMessage('progressNodeDetailTitle', locale, 'ui')

  return (
    <>
      <div
        className={`node-detail-overlay ${isOpen ? 'node-detail-overlay--visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`node-detail-drawer ${isOpen ? 'node-detail-drawer--open' : ''}`}
        aria-label={defaultTitle}
        role="complementary"
      >
        <div className="node-drawer-header">
          <span className="node-drawer-title">{title ?? defaultTitle}</span>
          <button
            type="button"
            className="node-drawer-close"
            onClick={onClose}
            aria-label={resolveMessage('progressNodeClosePanel', locale, 'ui')}
          >
            ✕
          </button>
        </div>
        <div className="node-drawer-body">{children}</div>
      </aside>
    </>
  )
}
