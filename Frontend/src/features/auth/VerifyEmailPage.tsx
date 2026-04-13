import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './auth.css'

/**
 * VerifyEmailPage: reads ?token= from URL and redirects to backend
 * which handles verification and sets auth cookies, then redirects to /dashboard.
 */
export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const token = searchParams.get('token')

  useEffect(() => {
    if (token) {
      window.location.href = `/api/auth/verify-email?token=${encodeURIComponent(token)}`
    }
  }, [token])

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="auth-logo" style={{ justifyContent: 'center' }}>
          <div className="auth-logo-mark">工</div>
          <span className="auth-logo-name">{resolveMessage('authAppName', locale, 'ui')}</span>
        </div>
        {token ? (
          <>
            <h1 className="auth-heading" style={{ textAlign: 'center' }}>{resolveMessage('authVerifyingHeading', locale, 'ui')}</h1>
            <p className="auth-subheading" style={{ textAlign: 'center' }}>
              {resolveMessage('authVerifyingSubheading', locale, 'ui')}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  border: '3px solid var(--b-default)',
                  borderTopColor: 'var(--t-900)',
                  borderRadius: '50%',
                  animation: 'auth-spin 0.8s linear infinite',
                }}
              />
            </div>
          </>
        ) : (
          <>
            <h1 className="auth-heading" style={{ textAlign: 'center' }}>{resolveMessage('authVerifyInvalidLink', locale, 'ui')}</h1>
            <p className="auth-subheading" style={{ textAlign: 'center' }}>
              {resolveMessage('authVerifyInvalidLinkSub', locale, 'ui')}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
