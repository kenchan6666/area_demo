import { useState } from 'react'

type AcceptanceWorkflowProps = {
  projectId: string
}

type AcceptanceStatus = 'draft' | 'pending_review' | 'accepted'

export function AcceptanceWorkflow({ projectId }: AcceptanceWorkflowProps) {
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
      <h3>AI Acceptance Workflow</h3>
      <p data-testid="acceptance-project-id">Project: {projectId}</p>
      <label htmlFor="acceptance-upload">Upload progress photos</label>
      <input id="acceptance-upload" type="file" multiple onChange={onFileChange} />
      <p data-testid="acceptance-upload-count">Uploaded files: {files.length}</p>

      <button type="button" onClick={toggleDefectMark} data-testid="acceptance-defect-toggle">
        {defectMarked ? 'Defect marked' : 'Mark defect'}
      </button>

      <button
        type="button"
        onClick={confirmAcceptance}
        disabled={files.length === 0}
        data-testid="acceptance-confirm-button"
      >
        Confirm acceptance
      </button>

      <p data-testid="acceptance-status">Status: {status}</p>
    </section>
  )
}
