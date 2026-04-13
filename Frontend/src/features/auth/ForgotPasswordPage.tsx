import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as authClient from '../../services/authClient'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './auth.css'

export default function ForgotPasswordPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await authClient.forgotPassword(email)
      setSuccess(true)
    } catch (err: unknown) {
      const e = err as { message?: string }
      setError(e.message ?? resolveMessage('authForgotError', locale, 'ui'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-mark">工</div>
          <span className="auth-logo-name">{resolveMessage('authAppName', locale, 'ui')}</span>
        </div>

        <h1 className="auth-heading">{resolveMessage('authForgotHeading', locale, 'ui')}</h1>
        <p className="auth-subheading">
          {resolveMessage('authForgotSubheading', locale, 'ui')}
        </p>

        {success ? (
          <div className="auth-success">
            {resolveMessage('authForgotSuccess', locale, 'ui')}
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="auth-field">
              <label className="auth-label" htmlFor="email">{resolveMessage('authEmailLabel', locale, 'ui')}</label>
              <input
                className="auth-input"
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError('') }}
                required
                autoComplete="email"
              />
            </div>

            {error && <div className="auth-error">{error}</div>}

            <button className="auth-btn-primary" type="submit" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : resolveMessage('authSendResetBtn', locale, 'ui')}
            </button>
          </form>
        )}

        <p className="auth-footer">
          <Link to="/login">{resolveMessage('authBackToLogin', locale, 'ui')}</Link>
        </p>
      </div>
    </div>
  )
}
