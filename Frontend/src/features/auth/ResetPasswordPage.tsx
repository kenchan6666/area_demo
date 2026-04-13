import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import * as authClient from '../../services/authClient'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './auth.css'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const token = searchParams.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 8) {
      setError(resolveMessage('authResetMinLength', locale, 'ui'))
      return
    }
    setLoading(true)
    setError('')
    try {
      await authClient.resetPassword({ token, new_password: password })
      setSuccess(true)
      setTimeout(() => navigate('/login', { replace: true }), 3000)
    } catch (err: unknown) {
      const e = err as { message?: string }
      setError(e.message ?? resolveMessage('authResetError', locale, 'ui'))
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h1 className="auth-heading">{resolveMessage('authInvalidLink', locale, 'ui')}</h1>
          <p className="auth-subheading">{resolveMessage('authInvalidLinkSub', locale, 'ui')}</p>
          <p className="auth-footer"><Link to="/forgot-password">{resolveMessage('authReapply', locale, 'ui')}</Link></p>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-mark">工</div>
          <span className="auth-logo-name">{resolveMessage('authAppName', locale, 'ui')}</span>
        </div>

        <h1 className="auth-heading">{resolveMessage('authResetHeading', locale, 'ui')}</h1>
        <p className="auth-subheading">{resolveMessage('authResetSubheading', locale, 'ui')}</p>

        {success ? (
          <div className="auth-success">
            {resolveMessage('authResetSuccess', locale, 'ui')}
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label className="auth-label" htmlFor="password">{resolveMessage('authNewPasswordLabel', locale, 'ui')}</label>
              <div className="auth-input-wrap">
                <input
                  className="auth-input"
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  placeholder={resolveMessage('authNewPasswordPlaceholder', locale, 'ui')}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError('') }}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="auth-pw-toggle"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? resolveMessage('authHidePassword', locale, 'ui') : resolveMessage('authShowPassword', locale, 'ui')}
                >
                  {showPw ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && <div className="auth-error">{error}</div>}

            <button className="auth-btn-primary" type="submit" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : resolveMessage('authSavePasswordBtn', locale, 'ui')}
            </button>
          </form>
        )}

        <p className="auth-footer"><Link to="/login">{resolveMessage('authBackToLogin', locale, 'ui')}</Link></p>
      </div>
    </div>
  )
}
