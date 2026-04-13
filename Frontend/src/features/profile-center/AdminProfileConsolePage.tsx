import { useState } from 'react'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import { AccountStatusActionsPanel } from './components/AccountStatusActionsPanel'
import { AdminAuditTimeline } from './components/AdminAuditTimeline'
import { AdminCaseNotesPanel } from './components/AdminCaseNotesPanel'
import { AdminUserDirectoryTable } from './components/AdminUserDirectoryTable'
import { ComplianceDashboardPanel } from './components/ComplianceDashboardPanel'
import { TrustBadgeControlPanel } from './components/TrustBadgeControlPanel'
import { VerificationQueuePanel } from './components/VerificationQueuePanel'
import {
  applyAccountStatusAction,
  confirmTrustBadgeOverride,
  listAdminAuditEvents,
  requestTrustBadgeOverride,
  searchUsersByAdmin,
  upsertAdminCase,
} from './services/adminMockService'
import { getProfileCenterState, selectAdminCases, selectVerificationCases } from './state/profileCenterStore'
import type { UserProfile } from './types/profileCenter.types'

function resolveInitialSelectedUserId() {
  const configuredUserId = import.meta.env.VITE_PROFILE_CENTER_USER_ID
  const availableUsers = getProfileCenterState().userProfiles

  if (configuredUserId && availableUsers.some((item) => item.id === configuredUserId)) {
    return configuredUserId
  }

  return availableUsers[0]?.id ?? configuredUserId ?? ''
}

export function AdminProfileConsolePage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [selectedUserId, setSelectedUserId] = useState(resolveInitialSelectedUserId)
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<UserProfile[]>([...getProfileCenterState().userProfiles])
  const [message, setMessage] = useState<string | null>(null)
  const [overrideRequestId, setOverrideRequestId] = useState<string | null>(null)
  const [auditVersion, setAuditVersion] = useState(0)

  const refreshUsers = async (nextQuery = query) => {
    const result = await searchUsersByAdmin({
      query: nextQuery,
      page: 1,
      pageSize: 20,
    })
    setUsers(result.users)
    setSelectedUserId((current: string) => (
      result.users.some((item) => item.id === current) ? current : (result.users[0]?.id ?? current)
    ))
  }

  const onRequestOverride = async () => {
    const result = await requestTrustBadgeOverride(selectedUserId, 'compliance-admin-001', 'compliance_admin', {
      targetBadgeLevel: 'verified',
      reason: 'manual review completed',
    })
    setOverrideRequestId(result.overrideRequestId)
    setMessage(resolveMessage('adminConsoleMsgOverrideRequested', locale, 'ui'))
    setAuditVersion((current) => current + 1)
  }

  const onConfirmOverride = async () => {
    if (!overrideRequestId) {
      setMessage(resolveMessage('adminConsoleMsgNoOverride', locale, 'ui'))
      return
    }

    await confirmTrustBadgeOverride(overrideRequestId, 'operations-admin-001', 'operations_admin')
    setMessage(resolveMessage('adminConsoleMsgOverrideConfirmed', locale, 'ui'))
    setAuditVersion((current) => current + 1)
  }

  const onSuspend = async () => {
    await applyAccountStatusAction(selectedUserId, 'operations-admin-001', 'operations_admin', {
      targetStatus: 'suspended',
      reason: 'manual compliance hold',
    })
    await refreshUsers(query)
    setMessage(resolveMessage('adminConsoleMsgSuspended', locale, 'ui'))
    setAuditVersion((current) => current + 1)
  }

  const onActivate = async () => {
    await applyAccountStatusAction(selectedUserId, 'operations-admin-001', 'operations_admin', {
      targetStatus: 'active',
      reason: 'manual release after review',
    })
    await refreshUsers(query)
    setMessage(resolveMessage('adminConsoleMsgActivated', locale, 'ui'))
    setAuditVersion((current) => current + 1)
  }

  const onAddNote = async (caseId: string, note: string) => {
    await upsertAdminCase(caseId, 'verification-admin-001', {
      caseType: 'verification_review',
      userProfileId: selectedUserId,
      status: 'in_review',
      note,
    })
    setMessage(resolveMessage('adminConsoleMsgNoteAdded', locale, 'ui'))
    setAuditVersion((current) => current + 1)
  }

  const auditEvents = listAdminAuditEvents()
  const selectedUserCases = selectAdminCases(selectedUserId)
  const verificationQueue = selectVerificationCases(selectedUserId)
  const softDeletedCount = getProfileCenterState().userProfiles.filter((item) => item.profileStatus === 'soft_deleted').length

  return (
    <section className="portal-card" data-testid="admin-profile-console-page">
      {/* Page header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          paddingBottom: '16px',
          marginBottom: '16px',
          borderBottom: '1px solid var(--b-default)',
        }}
      >
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: '0 0 4px' }}>{resolveMessage('adminConsoleTitle', locale, 'ui')}</h2>
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--t-500)' }} data-testid="selected-user-id">
            {resolveMessage('adminConsoleSelectedUser', locale, 'ui')}{selectedUserId}
          </p>
        </div>
        {message ? <p aria-live="polite" style={{ margin: 0, fontSize: '0.82rem', color: 'var(--risk-safe)' }}>{message}</p> : null}
      </div>

      {/* Search + directory */}
      <div style={{ marginBottom: '16px' }}>
        <label>
          <span>{resolveMessage('adminConsoleSearchLabel', locale, 'ui')}</span>
          <input
            aria-label={resolveMessage('adminConsoleSearchLabel', locale, 'ui')}
            value={query}
            onChange={(event) => {
              const nextQuery = event.target.value
              setQuery(nextQuery)
              void refreshUsers(nextQuery)
            }}
          />
        </label>
        <p data-testid="admin-result-count" style={{ margin: '8px 0 0', fontSize: '0.78rem', color: 'var(--t-500)' }}>
          {resolveMessage('adminConsoleResultCount', locale, 'ui')}{users.length}
        </p>
      </div>
      <AdminUserDirectoryTable users={users} onSelectUser={setSelectedUserId} />

      {/* Compliance overview */}
      <div className="card-grid" style={{ marginBottom: '8px' }}>
        <ComplianceDashboardPanel
          escalatedCount={verificationQueue.filter((item) => item.status === 'escalated').length}
          softDeletedCount={softDeletedCount}
          pendingOverrideCount={overrideRequestId ? 1 : 0}
        />
        <VerificationQueuePanel cases={verificationQueue} />
      </div>

      {/* Actions */}
      <div className="card-grid" style={{ marginBottom: '8px' }}>
        <TrustBadgeControlPanel onRequestOverride={onRequestOverride} onConfirmOverride={onConfirmOverride} />
        <AccountStatusActionsPanel onSuspend={onSuspend} onActivate={onActivate} />
      </div>

      <AdminCaseNotesPanel cases={selectedUserCases} onAddNote={onAddNote} />
      <AdminAuditTimeline key={`audit-${auditVersion}`} events={auditEvents.events} />
    </section>
  )
}