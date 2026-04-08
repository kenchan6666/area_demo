import { useState } from 'react'

import type { UpdateSecurityPreferencesPayload } from '../services/contracts'
import type { SecurityPreferenceSet } from '../types/profileCenter.types'

type SecurityPreferencesPanelProps = {
  preferences: SecurityPreferenceSet
  disabled?: boolean
  onSave: (payload: UpdateSecurityPreferencesPayload) => Promise<void>
}

export function SecurityPreferencesPanel({ preferences, disabled = false, onSave }: SecurityPreferencesPanelProps) {
  const [draft, setDraft] = useState({
    mfaEnabled: preferences.mfaEnabled,
    loginAlertEnabled: preferences.loginAlertEnabled,
    deviceTrustEnabled: preferences.deviceTrustEnabled,
    sessionTimeoutMinutes: preferences.sessionTimeoutMinutes,
  })

  return (
    <section className="portal-card" aria-label="Security preferences panel">
      <h3>Security Settings</h3>
      <div style={{ display: 'grid', gap: '4px', marginBottom: '14px' }}>
        <div className="toggle-row">
          <input
            type="checkbox"
            aria-label="Enable MFA"
            checked={draft.mfaEnabled}
            disabled={disabled}
            onChange={(event) => setDraft((current) => ({ ...current, mfaEnabled: event.target.checked }))}
          />
          <span>Enable MFA</span>
        </div>
        <div className="toggle-row">
          <input
            type="checkbox"
            aria-label="Enable Login Alerts"
            checked={draft.loginAlertEnabled}
            disabled={disabled}
            onChange={(event) => setDraft((current) => ({ ...current, loginAlertEnabled: event.target.checked }))}
          />
          <span>Enable Login Alerts</span>
        </div>
        <div className="toggle-row">
          <input
            type="checkbox"
            aria-label="Enable Trusted Devices"
            checked={draft.deviceTrustEnabled}
            disabled={disabled}
            onChange={(event) => setDraft((current) => ({ ...current, deviceTrustEnabled: event.target.checked }))}
          />
          <span>Enable Trusted Devices</span>
        </div>
      </div>
      <label style={{ marginBottom: '16px' }}>
        <span>Session Timeout Minutes</span>
        <input
          type="number"
          aria-label="Session Timeout Minutes"
          value={draft.sessionTimeoutMinutes}
          disabled={disabled}
          onChange={(event) =>
            setDraft((current) => ({ ...current, sessionTimeoutMinutes: Number(event.target.value) || 0 }))
          }
        />
      </label>
      <button type="button" className="export-cta" disabled={disabled} onClick={() => void onSave(draft)}>
        Save Security Settings
      </button>
    </section>
  )
}