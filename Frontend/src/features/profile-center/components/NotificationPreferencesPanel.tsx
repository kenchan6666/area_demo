import { useState } from 'react'

import type { UpdateNotificationPreferencesPayload } from '../services/contracts'
import type { NotificationPreferenceSet } from '../types/profileCenter.types'

type NotificationPreferencesPanelProps = {
  preferences: NotificationPreferenceSet
  disabled?: boolean
  onSave: (payload: UpdateNotificationPreferencesPayload) => Promise<void>
}

export function NotificationPreferencesPanel({ preferences, disabled = false, onSave }: NotificationPreferencesPanelProps) {
  const [channels, setChannels] = useState(preferences.channels)
  const [categories, setCategories] = useState(preferences.categoryPreferences)

  return (
    <section className="portal-card" aria-label="Notification preferences panel">
      <h3>Notification Preferences</h3>
      <p style={{ margin: '0 0 12px', fontSize: '0.75rem', color: 'var(--t-500)' }}>
        Mandatory: {preferences.mandatoryCategories.join(', ')}
      </p>
      <p
        style={{
          margin: '0 0 6px',
          fontSize: '0.62rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--t-500)',
        }}
      >
        Channels
      </p>
      <div style={{ display: 'grid', gap: '4px', marginBottom: '14px' }}>
        {channels.map((channelPreference, index) => (
          <div key={channelPreference.channel} className="toggle-row">
            <input
              type="checkbox"
              aria-label={`Channel ${channelPreference.channel}`}
              checked={channelPreference.enabled}
              disabled={disabled}
              onChange={(event) =>
                setChannels((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, enabled: event.target.checked } : item,
                  ),
                )
              }
            />
            <span>{channelPreference.channel}</span>
          </div>
        ))}
      </div>
      <p
        style={{
          margin: '0 0 6px',
          fontSize: '0.62rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--t-500)',
        }}
      >
        Categories
      </p>
      <div style={{ display: 'grid', gap: '4px', marginBottom: '16px' }}>
        {categories.map((categoryPreference, index) => (
          <div key={categoryPreference.category} className="toggle-row">
            <input
              type="checkbox"
              aria-label={`Category ${categoryPreference.category}`}
              checked={categoryPreference.enabled}
              disabled={disabled}
              onChange={(event) =>
                setCategories((current) =>
                  current.map((item, itemIndex) =>
                    itemIndex === index ? { ...item, enabled: event.target.checked } : item,
                  ),
                )
              }
            />
            <span>{categoryPreference.category}</span>
          </div>
        ))}
      </div>
      <button type="button" className="export-cta" disabled={disabled} onClick={() => void onSave({ channels, categoryPreferences: categories })}>
        Save Notification Preferences
      </button>
    </section>
  )
}