import { useState } from 'react'

type ProgressCheckInPageProps = {
  projectId: string
}

type AcceptanceState = 'pending' | 'accepted' | 'rework_required'

export function ProgressCheckInPage({ projectId }: ProgressCheckInPageProps) {
  const [uploadedCount, setUploadedCount] = useState(0)
  const [acceptanceState, setAcceptanceState] = useState<AcceptanceState>('pending')

  function onUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    setUploadedCount(files.length)
    if (files.length > 0) {
      setAcceptanceState('accepted')
    }
  }

  return (
    <section className="portal-card" data-testid="progress-check-in-page">
      <h3>Progress Check-In</h3>
      <p data-testid="progress-check-in-project">Project: {projectId}</p>

      <label htmlFor="progress-stage-upload">Stage Upload</label>
      <input id="progress-stage-upload" type="file" multiple onChange={onUpload} />
      <p data-testid="progress-upload-count">Uploaded assets: {uploadedCount}</p>

      <p data-testid="progress-delay-indicator">Delay indicator: monitor thresholds at 3 and 7 days.</p>
      <p data-testid="progress-acceptance-state">Acceptance: {acceptanceState}</p>
      <p data-testid="progress-admissibility-cue">Admissibility cue: evidence marker required for dispute exports.</p>
    </section>
  )
}
