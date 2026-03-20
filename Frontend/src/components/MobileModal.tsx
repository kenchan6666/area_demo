import type { ReactNode } from 'react'

import { useUiStore } from '../app/store'

type MobileModalProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

export function MobileModal({ open, title, onClose, children }: MobileModalProps) {
  const { runtimeState } = useUiStore()

  if (!open) {
    return null
  }

  const mode = runtimeState.viewportMode === 'mobile' ? 'fullscreen' : 'centered'

  return (
    <div className="mobile-modal-overlay" data-testid="mobile-modal-overlay">
      <section className={`mobile-modal mobile-modal-${mode}`} data-testid="mobile-modal" data-mode={mode}>
        <header className="mobile-modal-header">
          <h2>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog">
            Close
          </button>
        </header>
        <div className="mobile-modal-body">{children}</div>
      </section>
    </div>
  )
}