import { useUiStore } from '../../../app/store'
import { resolveMessage } from '../../../i18n/messages'

interface NodeStatusToggleProps {
  isCompleted: boolean
  completedAt: string | null
  onToggle: () => Promise<void>
  loading?: boolean
}

export function NodeStatusToggle({ isCompleted, completedAt, onToggle, loading }: NodeStatusToggleProps) {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale

  const formattedTime = completedAt
    ? new Date(completedAt).toLocaleString('zh-HK', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className="status-toggle-wrap">
      <button
        type="button"
        className={`status-toggle-btn ${isCompleted ? 'status-toggle-btn--completed' : 'status-toggle-btn--pending'} ${loading ? 'status-toggle-btn--loading' : ''}`}
        onClick={onToggle}
        disabled={loading}
        aria-pressed={isCompleted}
      >
        {loading
          ? resolveMessage('progressStatusProcessing', locale, 'ui')
          : isCompleted
            ? resolveMessage('progressStatusCompleted', locale, 'ui')
            : resolveMessage('progressStatusMarkComplete', locale, 'ui')}
      </button>
      {isCompleted && formattedTime && (
        <p className="status-toggle-time">{resolveMessage('progressStatusCompletedAt', locale, 'ui')}{formattedTime}</p>
      )}
      {!isCompleted && (
        <p className="status-toggle-time status-toggle-time--empty">{resolveMessage('progressStatusNotCompleted', locale, 'ui')}</p>
      )}
    </div>
  )
}
