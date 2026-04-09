import type { RenovationTier } from '../types'

type Props = {
  value: RenovationTier
  disabled?: boolean
  onChange: (value: RenovationTier) => void
}

export function TierSelector({ value, disabled = false, onChange }: Props) {
  return (
    <div className="ren-tier-selector">
      <button
        type="button"
        className={value === 'high' ? 'active' : ''}
        disabled={disabled}
        onClick={() => onChange('high')}
      >
        高
      </button>
      <button
        type="button"
        className={value === 'medium' ? 'active' : ''}
        disabled={disabled}
        onClick={() => onChange('medium')}
      >
        中
      </button>
      <button
        type="button"
        className={value === 'low' ? 'active' : ''}
        disabled={disabled}
        onClick={() => onChange('low')}
      >
        低
      </button>
    </div>
  )
}
