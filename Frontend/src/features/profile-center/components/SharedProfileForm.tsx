import { useState } from 'react'

import type { UpdateUserProfilePayload } from '../services/contracts'
import type { UserProfile } from '../types/profileCenter.types'

type SharedProfileFormProps = {
  profile: UserProfile
  disabled?: boolean
  onSave: (payload: UpdateUserProfilePayload) => Promise<void>
}

export function SharedProfileForm({ profile, disabled = false, onSave }: SharedProfileFormProps) {
  const [formState, setFormState] = useState({
    displayName: profile.displayName,
    legalName: profile.legalName ?? '',
    mobile: profile.mobile,
    locale: profile.locale,
    timezone: profile.timezone,
  })

  return (
    <section className="portal-card" aria-label="Shared profile form">
      <h3>Shared Identity</h3>
      <div style={{ display: 'grid', gap: '14px', marginBottom: '16px' }}>
        <label>
          <span>Display Name</span>
          <input
            aria-label="Display Name"
            value={formState.displayName}
            disabled={disabled}
            onChange={(event) => setFormState((current) => ({ ...current, displayName: event.target.value }))}
          />
        </label>
        <label>
          <span>Legal Name</span>
          <input
            aria-label="Legal Name"
            value={formState.legalName}
            disabled={disabled}
            onChange={(event) => setFormState((current) => ({ ...current, legalName: event.target.value }))}
          />
        </label>
        <label>
          <span>Mobile</span>
          <input
            aria-label="Mobile"
            value={formState.mobile}
            disabled={disabled}
            onChange={(event) => setFormState((current) => ({ ...current, mobile: event.target.value }))}
          />
        </label>
        <label>
          <span>Locale</span>
          <input
            aria-label="Locale"
            value={formState.locale}
            disabled={disabled}
            onChange={(event) => setFormState((current) => ({ ...current, locale: event.target.value }))}
          />
        </label>
        <label>
          <span>Timezone</span>
          <input
            aria-label="Timezone"
            value={formState.timezone}
            disabled={disabled}
            onChange={(event) => setFormState((current) => ({ ...current, timezone: event.target.value }))}
          />
        </label>
      </div>
      <button
        type="button"
        className="export-cta"
        disabled={disabled}
        onClick={() =>
          void onSave({
            ...formState,
            legalName: formState.legalName || null,
            version: profile.version,
          })
        }
      >
        Save Shared Profile
      </button>
    </section>
  )
}