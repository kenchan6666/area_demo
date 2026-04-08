import { useEffect, useState } from 'react'

import { useUiStore } from '../../app/store'
import { resolveFeatureCatalogMessage } from '../../i18n/featureCatalog'
import { resolveMessage } from '../../i18n/messages'
import { AccountLifecyclePanel } from './components/AccountLifecyclePanel'
import { LinkedRecordsPanel } from './components/LinkedRecordsPanel'
import { NotificationPreferencesPanel } from './components/NotificationPreferencesPanel'
import { ProfileCompletenessCard } from './components/ProfileCompletenessCard'
import { RoleExtensionTabs } from './components/RoleExtensionTabs'
import { SecurityPreferencesPanel } from './components/SecurityPreferencesPanel'
import { SharedProfileForm } from './components/SharedProfileForm'
import { getProfileCenterWorkspace, processDeletionRequest, updateUserProfile, upsertRoleExtension } from './services/profileMockService'
import { getNotificationPreferences, getSecurityPreferences, updateNotificationPreferences, updateSecurityPreferences } from './services/settingsMockService'
import { selectLinkedRecords } from './state/profileCenterStore'
import type {
  GetProfileCenterWorkspaceResponse,
  UpdateNotificationPreferencesPayload,
  UpdateSecurityPreferencesPayload,
  UpdateUserProfilePayload,
  UpsertRoleExtensionPayload,
} from './services/contracts'
import type { NotificationPreferenceSet, SecurityPreferenceSet } from './types/profileCenter.types'

export function ProfileCenterPage() {
  const defaultUserProfileId = import.meta.env.VITE_PROFILE_CENTER_USER_ID ?? 'user-profile-001'
  const { runtimeState } = useUiStore()
  const [workspace, setWorkspace] = useState<GetProfileCenterWorkspaceResponse | null>(null)
  const [loading, setLoading] = useState(Boolean(defaultUserProfileId))
  const [securityPreferences, setSecurityPreferences] = useState<SecurityPreferenceSet | null>(null)
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferenceSet | null>(null)
  const [error, setError] = useState<string | null>(
    defaultUserProfileId ? null : 'No profile user id configured. Set VITE_PROFILE_CENTER_USER_ID to load database data.',
  )
  const [feedback, setFeedback] = useState<string | null>(null)

  const locale = runtimeState.locale
  const pageTitle = resolveFeatureCatalogMessage('profileCenterTitle', locale)
  const settingsHeading = resolveFeatureCatalogMessage('profileSettingsSection', locale)
  const activeUserProfileId = workspace?.userProfile.id ?? defaultUserProfileId

  const loadWorkspaceBundle = async (userProfileId: string) => {
    try {
      return await Promise.all([
        getProfileCenterWorkspace(userProfileId),
        getSecurityPreferences(userProfileId),
        getNotificationPreferences(userProfileId),
      ])
    } catch (loadError) {
      if (userProfileId !== 'user-profile-001') {
        return Promise.all([
          getProfileCenterWorkspace('user-profile-001'),
          getSecurityPreferences('user-profile-001'),
          getNotificationPreferences('user-profile-001'),
        ])
      }

      throw loadError
    }
  }

  useEffect(() => {
    if (!defaultUserProfileId) {
      return
    }

    let mounted = true

    void loadWorkspaceBundle(defaultUserProfileId)
      .then(([nextWorkspace, nextSecurityPreferences, nextNotificationPreferences]) => {
        if (mounted) {
          setWorkspace(nextWorkspace)
          setSecurityPreferences(nextSecurityPreferences)
          setNotificationPreferences(nextNotificationPreferences)
        }
      })
      .catch((loadError) => {
        if (mounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load profile workspace')
        }
      })
      .finally(() => {
        if (mounted) {
          setLoading(false)
        }
      })

    return () => {
      mounted = false
    }
  }, [])

  const refreshWorkspace = async () => {
    if (!defaultUserProfileId) {
      return
    }

    const [nextWorkspace, nextSecurityPreferences, nextNotificationPreferences] = await loadWorkspaceBundle(activeUserProfileId)
    setWorkspace(nextWorkspace)
    setSecurityPreferences(nextSecurityPreferences)
    setNotificationPreferences(nextNotificationPreferences)
  }

  const saveSharedProfile = async (payload: UpdateUserProfilePayload) => {
    try {
      setError(null)
      const result = await updateUserProfile(activeUserProfileId, payload)
      await refreshWorkspace()
      setFeedback(`Shared profile saved at ${result.userProfile.updatedAt}`)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save shared profile')
    }
  }

  const saveRoleExtension = async (
    roleCode: Parameters<typeof upsertRoleExtension>[1],
    payload: UpsertRoleExtensionPayload,
  ) => {
    try {
      setError(null)
      const result = await upsertRoleExtension(activeUserProfileId, roleCode, payload)
      await refreshWorkspace()
      setFeedback(`Role extension saved. Missing fields: ${result.missingFields.join(', ') || 'none'}`)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save role extension')
    }
  }

  const deleteProfile = async () => {
    try {
      setError(null)
      const result = await processDeletionRequest(activeUserProfileId, 'user-001')
      await refreshWorkspace()
      setFeedback(`Deletion requested. Records retained for ${result.retention.retentionYears} years.`)
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to process deletion request')
    }
  }

  const saveSecurityPreferences = async (payload: UpdateSecurityPreferencesPayload) => {
    try {
      setError(null)
      const result = await updateSecurityPreferences(activeUserProfileId, payload)
      await refreshWorkspace()
      setFeedback(`Security settings saved with audit ${result.auditEventId}`)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save security settings')
    }
  }

  const saveNotificationPreferences = async (payload: UpdateNotificationPreferencesPayload) => {
    try {
      setError(null)
      const result = await updateNotificationPreferences(activeUserProfileId, payload)
      await refreshWorkspace()
      setFeedback(
        `Notification preferences saved. Security enabled: ${result.notificationPreferences.categoryPreferences
          .filter((item) => item.category === 'security')
          .every((item) => item.enabled)}`,
      )
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save notification preferences')
    }
  }

  const pageHeader = (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        paddingBottom: '18px',
        marginBottom: '18px',
        borderBottom: '1px solid var(--b-default)',
      }}
    >
      <div>
        <h2 style={{ margin: '0 0 6px' }}>{pageTitle}</h2>
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--t-500)' }}>
          <span data-testid="verification-readiness-summary">
            {workspace
              ? `${workspace.completeness.missingItems.length} missing item(s) · ${workspace.roleExtensions.length} active role profile(s)`
              : resolveMessage('languageSelectorHint', locale, 'ui')}
          </span>
        </p>
      </div>
    </div>
  )

  if (loading) {
    return (
      <section className="portal-card">
        {pageHeader}
        <p style={{ color: 'var(--t-500)' }}>{resolveMessage('profileWorkspaceLoading', locale, 'ui')}</p>
      </section>
    )
  }

  if (!workspace || !securityPreferences || !notificationPreferences) {
    return (
      <section className="portal-card">
        {pageHeader}
        <p role="alert" style={{ color: 'var(--risk-critical)' }}>
          {resolveMessage('profileWorkspaceUnavailablePrefix', locale, 'ui')} {error ?? 'unknown error'}
        </p>
      </section>
    )
  }

  const linkedRecords = selectLinkedRecords(activeUserProfileId)
  const isSoftDeleted = workspace.userProfile.profileStatus === 'soft_deleted'

  return (
    <section className="portal-card" data-testid="profile-center-page">
      {/* Page header */}
      {pageHeader}
      <div className="status-row" style={{ marginTop: 0, marginBottom: '12px' }}>
        <span className="status-pill">Account status: {workspace.userProfile.profileStatus}</span>
        <span className="status-pill">Trust badge: {workspace.trustBadge.badgeLevel}</span>
      </div>

      {/* Soft-deleted banner */}
      {isSoftDeleted ? (
        <div className="risk-banner risk-warning" style={{ marginBottom: '18px' }}>
          <strong>Account Scheduled for Deletion</strong>
          <p>This account has a pending deletion request. All profile edits are disabled.</p>
        </div>
      ) : null}

      {/* System feedback */}
      {feedback ? <p aria-live="polite" style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--risk-safe)' }}>{feedback}</p> : null}
      {error ? <p role="alert" style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--risk-critical)' }}>{error}</p> : null}

      {/* Profile overview row */}
      <div className="card-grid" style={{ marginBottom: '8px' }}>
        <ProfileCompletenessCard
          overallPercent={workspace.completeness.overallPercent}
          missingItems={workspace.completeness.missingItems}
        />
        <LinkedRecordsPanel records={linkedRecords} />
      </div>

      {/* Identity & role forms */}
      <SharedProfileForm
        key={`shared-${workspace.userProfile.version}`}
        profile={workspace.userProfile}
        disabled={isSoftDeleted}
        onSave={saveSharedProfile}
      />
      <RoleExtensionTabs
        key={`roles-${workspace.roleExtensions.map((item) => `${item.roleCode}:${item.version}`).join('|')}`}
        roleExtensions={workspace.roleExtensions}
        disabled={isSoftDeleted}
        onSave={saveRoleExtension}
      />

      {/* Account settings */}
      <div
        style={{
          paddingTop: '6px',
          marginTop: '6px',
          borderTop: '1px solid var(--b-default)',
        }}
      >
        <p
          style={{
            margin: '0 0 4px',
            fontSize: '0.62rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.12em',
            color: 'var(--t-500)',
          }}
        >
          {settingsHeading}
        </p>
      </div>
      <SecurityPreferencesPanel
        key={`security-${securityPreferences.updatedAt}`}
        preferences={securityPreferences}
        disabled={isSoftDeleted}
        onSave={saveSecurityPreferences}
      />
      <NotificationPreferencesPanel
        key={`notifications-${notificationPreferences.updatedAt}`}
        preferences={notificationPreferences}
        disabled={isSoftDeleted}
        onSave={saveNotificationPreferences}
      />
      <AccountLifecyclePanel accountStatus={workspace.userProfile.profileStatus} disabled={isSoftDeleted} onRequestDeletion={deleteProfile} />
    </section>
  )
}