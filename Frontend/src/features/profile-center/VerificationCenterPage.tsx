import { useState } from 'react'

import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import { TrustBadgeStatusCard } from './components/TrustBadgeStatusCard'
import { VerificationChecklistPanel } from './components/VerificationChecklistPanel'
import { getTrustBadgeState } from './services/trustMockService'
import {
  listVerificationCases,
  reviewVerificationCase,
  runVerificationEscalationSweep,
  submitVerificationCase,
} from './services/verificationMockService'
import { selectPrimaryProfile, selectTrustBadgeState, selectVerificationCases } from './state/profileCenterStore'
import type { TrustBadgeState, VerificationCase } from './types/profileCenter.types'

function resolveDefaultUserProfileId() {
  const configuredUserId = import.meta.env.VITE_PROFILE_CENTER_USER_ID ?? 'user-profile-001'

  try {
    selectPrimaryProfile(configuredUserId)
    return configuredUserId
  } catch {
    return 'user-profile-001'
  }
}

const defaultUserProfileId = resolveDefaultUserProfileId()

function getInitialVerificationCases(): VerificationCase[] {
  return selectVerificationCases(defaultUserProfileId)
}

function getInitialTrustBadge(): TrustBadgeState {
  try {
    return selectTrustBadgeState(defaultUserProfileId)
  } catch {
    return {
      id: 'trust-empty',
      userProfileId: defaultUserProfileId,
      badgeLevel: 'none',
      visibilityStatus: 'hidden',
      eligibilityStatus: 'ineligible',
      eligibilityReasons: ['no-user-data'],
      overrideStatus: 'none',
      overrideRequestId: null,
      updatedAt: new Date(0).toISOString(),
    }
  }
}

export function VerificationCenterPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [cases, setCases] = useState<VerificationCase[]>(() => getInitialVerificationCases())
  const [trustBadge, setTrustBadge] = useState<TrustBadgeState>(() => getInitialTrustBadge())
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = async () => {
    if (!defaultUserProfileId) {
      return
    }

    const [verificationResult, nextTrustBadge] = await Promise.all([
      listVerificationCases(defaultUserProfileId),
      getTrustBadgeState(defaultUserProfileId),
    ])
    setCases(verificationResult.cases)
    setTrustBadge(nextTrustBadge)
  }

  const onSubmit = async () => {
    if (!defaultUserProfileId) {
      setError(resolveMessage('verificationNoProfileConfig', locale, 'ui'))
      return
    }

    setError(null)
    try {
      const result = await submitVerificationCase(defaultUserProfileId, {
        caseType: 'business',
        submittedItems: [
          {
            itemCode: 'business-registration',
            evidenceRef: 'file-br-001',
          },
        ],
      })
      await refresh()
      setMessage(`Verification submitted with escalation due at ${result.escalationDueAt}`)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to submit verification')
    }
  }

  const onEscalate = async () => {
    setError(null)
    try {
      const result = await runVerificationEscalationSweep('2026-04-05T10:00:00.000Z')
      await refresh()
      setMessage(`Escalated ${result.totalEscalated} verification case(s).`)
    } catch (escalationError) {
      setError(escalationError instanceof Error ? escalationError.message : 'Unable to run escalation sweep')
    }
  }

  const onRequireResubmission = async () => {
    const candidate = cases.find((item) => item.status === 'pending_review' || item.status === 'escalated')
    if (!candidate) {
      setMessage('No pending case available for review action.')
      return
    }

    setError(null)
    try {
      await reviewVerificationCase(candidate.id, 'verification-admin-001', {
        decision: 'resubmission_required',
        reviewNote: 'Please provide a renewed address proof document.',
      })
      await refresh()
      setMessage('Verification case moved to resubmission required.')
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'Unable to review verification case')
    }
  }

  const remediationCases = cases.filter((item) => item.status === 'resubmission_required')

  if (!defaultUserProfileId) {
    return (
      <section className="portal-card" data-testid="verification-center-page">
        <h2>{resolveMessage('verificationPageTitle', locale, 'ui')}</h2>
        <p role="alert">{resolveMessage('verificationNoProfileConfig', locale, 'ui')}</p>
      </section>
    )
  }

  return (
    <section className="portal-card" data-testid="verification-center-page">
      {/* Page header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingBottom: '16px',
          marginBottom: '16px',
          borderBottom: '1px solid var(--b-default)',
        }}
      >
        <h2 style={{ margin: 0 }}>{resolveMessage('verificationPageTitle', locale, 'ui')}</h2>
        <p data-testid="verification-case-count" style={{ margin: 0, fontSize: '0.82rem', color: 'var(--t-500)' }}>
          {resolveMessage('verificationOpenCases', locale, 'ui')}: {cases.length}
        </p>
      </div>

      {/* Trust review warning */}
      {trustBadge.eligibilityStatus === 'review_required' ? (
        <div className="risk-banner risk-warning" style={{ marginBottom: '16px' }}>
          <strong>{resolveMessage('verificationTrustReviewRequired', locale, 'ui')}</strong>
          <p>{resolveMessage('verificationTrustHiddenMessage', locale, 'ui')}</p>
        </div>
      ) : null}

      {/* Feedback */}
      {message ? <p aria-live="polite" style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--risk-safe)' }}>{message}</p> : null}
      {error ? <p role="alert" style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--risk-critical)' }}>{error}</p> : null}

      {/* Remediation alert */}
      {remediationCases.length > 0 ? (
        <div className="risk-banner risk-warning" style={{ marginBottom: '16px' }}>
          <strong>{resolveMessage('verificationResubmissionRequired', locale, 'ui')}</strong>
          <p>{resolveMessage('verificationResubmissionMessage', locale, 'ui')}</p>
        </div>
      ) : null}

      {/* Empty state */}
      {cases.length === 0 ? (
        <p style={{ margin: '0 0 16px', color: 'var(--t-500)', fontSize: '0.82rem' }}>
          {resolveMessage('verificationNoCases', locale, 'ui')}
        </p>
      ) : null}

      {/* Action buttons */}
      <div className="status-row" style={{ marginBottom: '16px' }}>
        <button type="button" className="export-cta" onClick={() => void onSubmit()}>
          {resolveMessage('verificationSubmitBusiness', locale, 'ui')}
        </button>
        <button type="button" className="export-cta" onClick={() => void onEscalate()}>
          {resolveMessage('verificationRunEscalation', locale, 'ui')}
        </button>
        <button type="button" className="export-cta" onClick={() => void onRequireResubmission()}>
          {resolveMessage('verificationMarkResubmission', locale, 'ui')}
        </button>
      </div>

      <VerificationChecklistPanel cases={cases} />
      <TrustBadgeStatusCard trustBadge={trustBadge} />
    </section>
  )
}