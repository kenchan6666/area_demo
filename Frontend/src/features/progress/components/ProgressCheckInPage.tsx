import { useState } from 'react'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

type ProgressCheckInPageProps = {
  projectId: string
}

type AcceptanceState = 'pending' | 'accepted' | 'rework_required'

export function ProgressCheckInPage({ projectId }: ProgressCheckInPageProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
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
      <h3>{resolveMessage('progressCheckInTitle', locale, 'ui')}</h3>
      <p data-testid="progress-check-in-project">{resolveMessage('progressCheckInProject', locale, 'ui')}{projectId}</p>

      <label htmlFor="progress-stage-upload">{resolveMessage('progressCheckInStageUpload', locale, 'ui')}</label>
      <input id="progress-stage-upload" type="file" multiple onChange={onUpload} />
      <p data-testid="progress-upload-count">{resolveMessage('progressCheckInUploadedAssets', locale, 'ui')}{uploadedCount}</p>

      <p data-testid="progress-delay-indicator">{resolveMessage('progressCheckInDelayIndicator', locale, 'ui')}</p>
      <p data-testid="progress-acceptance-state">{resolveMessage('progressCheckInAcceptance', locale, 'ui')}{acceptanceState}</p>
      <p data-testid="progress-admissibility-cue">{resolveMessage('progressCheckInAdmissibility', locale, 'ui')}</p>
    </section>
  )
}
