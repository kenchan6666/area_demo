import { useMemo, useState } from 'react'

import type { UpsertRoleExtensionPayload } from '../services/contracts'
import type { RoleExtensionProfile } from '../types/profileCenter.types'

type RoleExtensionTabsProps = {
  roleExtensions: RoleExtensionProfile[]
  disabled?: boolean
  onSave: (roleCode: RoleExtensionProfile['roleCode'], payload: UpsertRoleExtensionPayload) => Promise<void>
}

function valueToInput(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }

  return value === undefined || value === null ? '' : String(value)
}

export function RoleExtensionTabs({ roleExtensions, disabled = false, onSave }: RoleExtensionTabsProps) {
  const [activeRole, setActiveRole] = useState<RoleExtensionProfile['roleCode']>(roleExtensions[0]?.roleCode ?? 'homeowner')
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>(() =>
    Object.fromEntries(
      roleExtensions.map((extension) => [
        extension.roleCode,
        Object.fromEntries(
          Array.from(new Set([...Object.keys(extension.extensionData), ...extension.requiredFields])).map((field) => [
            field,
            valueToInput(extension.extensionData[field]),
          ]),
        ),
      ]),
    ),
  )

  const activeExtension = useMemo(
    () => roleExtensions.find((item) => item.roleCode === activeRole) ?? roleExtensions[0],
    [activeRole, roleExtensions],
  )

  if (!activeExtension) {
    return null
  }

  const fields = Array.from(new Set([...Object.keys(activeExtension.extensionData), ...activeExtension.requiredFields]))
  const activeDraft = drafts[activeExtension.roleCode] ?? {}

  return (
    <section className="portal-card" aria-label="Role extension workspace">
      <h3>Role Extensions</h3>
      <div role="tablist" aria-label="Role profiles" className="segmented" style={{ marginBottom: '16px' }}>
        {roleExtensions.map((extension) => (
          <button
            key={extension.id}
            type="button"
            role="tab"
            aria-selected={extension.roleCode === activeRole}
            onClick={() => setActiveRole(extension.roleCode)}
          >
            {extension.roleCode}
          </button>
        ))}
      </div>
      <p style={{ margin: '0 0 14px', fontSize: '0.82rem', color: 'var(--t-500)' }}>
        Completion: {activeExtension.completionPercent}%
      </p>
      <div style={{ display: 'grid', gap: '14px', marginBottom: '16px' }}>
        {fields.map((field) => (
          <label key={field}>
            <span>{`${activeExtension.roleCode}:${field}`}</span>
            <input
              aria-label={`${activeExtension.roleCode}:${field}`}
              value={activeDraft[field] ?? ''}
              disabled={disabled}
              onChange={(event) =>
                setDrafts((current) => ({
                  ...current,
                  [activeExtension.roleCode]: {
                    ...(current[activeExtension.roleCode] ?? {}),
                    [field]: event.target.value,
                  },
                }))
              }
            />
          </label>
        ))}
      </div>
      <button
        type="button"
        className="export-cta"
        disabled={disabled}
        onClick={() =>
          void onSave(activeExtension.roleCode, {
            extensionData: activeDraft,
            version: activeExtension.version,
          })
        }
      >
        Save Role Extension
      </button>
    </section>
  )
}