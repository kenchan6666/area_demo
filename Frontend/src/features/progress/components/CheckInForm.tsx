import { useState } from 'react'
import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

interface CheckInFormProps {
  onSubmit: (data: {
    itemCode: string
    progressPercent: number
    mediaUrl: string
    updatedAt: string
    comment: string
  }) => Promise<void>
}

export function CheckInForm({ onSubmit }: CheckInFormProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [itemCode, setItemCode] = useState('masonry')
  const [progressPercent, setProgressPercent] = useState(35)
  const [mediaUrl, setMediaUrl] = useState('mock://photo/latest')
  const [updatedAt, setUpdatedAt] = useState(new Date().toISOString().slice(0, 16))
  const [comment, setComment] = useState('')

  return (
    <section className="portal-card checkin-form">
      <h3>{resolveMessage('progressCheckInTitle', locale, 'ui')}</h3>
      <div className="checkin-grid">
        <label>
          {resolveMessage('progressCheckInItemCode', locale, 'ui')}
          <input value={itemCode} onChange={(event) => setItemCode(event.target.value)} />
        </label>
        <label>
          {resolveMessage('progressCheckInPercent', locale, 'ui')}
          <input
            type="number"
            value={progressPercent}
            min={0}
            max={100}
            onChange={(event) => setProgressPercent(Number(event.target.value))}
          />
        </label>
        <label>
          {resolveMessage('progressCheckInMedia', locale, 'ui')}
          <input value={mediaUrl} onChange={(event) => setMediaUrl(event.target.value)} />
        </label>
        <label>
          {resolveMessage('progressCheckInUpdatedAt', locale, 'ui')}
          <input
            type="datetime-local"
            value={updatedAt}
            onChange={(event) => setUpdatedAt(event.target.value)}
          />
        </label>
        <label>
          {resolveMessage('progressCheckInCommentLabel', locale, 'ui')}
          <input value={comment} onChange={(event) => setComment(event.target.value)} />
        </label>
      </div>
      <button
        type="button"
        className="budget-cta"
        onClick={() =>
          onSubmit({
            itemCode,
            progressPercent,
            mediaUrl,
            updatedAt,
            comment,
          })
        }
      >
        {resolveMessage('progressCheckInSubmit', locale, 'ui')}
      </button>
    </section>
  )
}
