import { useState } from 'react'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

type AcceptanceWorkflowProps = {
  projectId: string
}

type AcceptanceStatus = 'draft' | 'pending_review' | 'accepted'

export function AcceptanceWorkflow({ projectId }: AcceptanceWorkflowProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [files, setFiles] = useState<string[]>([])
  const [defectMarked, setDefectMarked] = useState(false)
  const [status, setStatus] = useState<AcceptanceStatus>('draft')

  function onFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const next = Array.from(event.target.files ?? []).map((file) => file.name)
    setFiles(next)
    if (next.length > 0 && status === 'draft') {
      setStatus('pending_review')
    }
  }

  function toggleDefectMark() {
    setDefectMarked((prev) => !prev)
  }

  function confirmAcceptance() {
    setStatus('accepted')
  }

  return (
    <section className="portal-card" data-testid="acceptance-workflow">
      <h3>{resolveMessage('progressAcceptanceTitle', locale, 'ui')}</h3>
      <p data-testid="acceptance-project-id">{resolveMessage('progressAcceptanceProject', locale, 'ui')}{projectId}</p>
      <label htmlFor="acceptance-upload">{resolveMessage('progressAcceptanceUpload', locale, 'ui')}</label>
      <input id="acceptance-upload" type="file" multiple onChange={onFileChange} />
      <p data-testid="acceptance-upload-count">{resolveMessage('progressAcceptanceUploaded', locale, 'ui')}{files.length}</p>

      <button type="button" onClick={toggleDefectMark} data-testid="acceptance-defect-toggle">
        {defectMarked
          ? resolveMessage('progressAcceptanceDefectMarked', locale, 'ui')
          : resolveMessage('progressAcceptanceMarkDefect', locale, 'ui')}
      </button>

      <button
        type="button"
        onClick={confirmAcceptance}
        disabled={files.length === 0}
        data-testid="acceptance-confirm-button"
      >
        {resolveMessage('progressAcceptanceConfirm', locale, 'ui')}
      </button>

      <p data-testid="acceptance-status">{resolveMessage('progressAcceptanceStatus', locale, 'ui')}{status}</p>
    </section>
  )
}
