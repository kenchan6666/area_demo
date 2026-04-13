import { resolveMessage } from '../../../i18n/messages'
import type { SupportedLocale } from '../../../types/domain'
import type { RenovationTier } from '../types'

type Props = {
  value: RenovationTier
  disabled?: boolean
  locale: SupportedLocale
  onChange: (value: RenovationTier) => void
}

export function TierSelector({ value, disabled = false, locale, onChange }: Props) {
  return (
    <div className="ren-tier-selector">
      <button
        type="button"
        className={value === 'high' ? 'active' : ''}
        disabled={disabled}
        onClick={() => onChange('high')}
      >
        {resolveMessage('renSelTierHigh', locale, 'ui')}
      </button>
      <button
        type="button"
        className={value === 'medium' ? 'active' : ''}
        disabled={disabled}
        onClick={() => onChange('medium')}
      >
        {resolveMessage('renSelTierMedium', locale, 'ui')}
      </button>
      <button
        type="button"
        className={value === 'low' ? 'active' : ''}
        disabled={disabled}
        onClick={() => onChange('low')}
      >
        {resolveMessage('renSelTierLow', locale, 'ui')}
      </button>
    </div>
  )
}
