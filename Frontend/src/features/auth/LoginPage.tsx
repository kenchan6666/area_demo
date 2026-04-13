import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import * as authClient from '../../services/authClient'
import { useAuthStore } from '../../app/authStore'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './auth.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { setCurrentUser } = useAuthStore()
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [form, setForm] = useState({ username: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await authClient.login(form)
      setCurrentUser(res.user)
      navigate('/dashboard', { replace: true })
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string }
      if (e.status === 429) {
        setError(e.message ?? resolveMessage('authLoginRateLimited', locale, 'ui'))
      } else {
        setError(resolveMessage('authLoginError', locale, 'ui'))
      }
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

        <h1 className="auth-heading">{resolveMessage('authLoginHeading', locale, 'ui')}</h1>
        <p className="auth-subheading">{resolveMessage('authLoginSubheading', locale, 'ui')}</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label className="auth-label" htmlFor="username">{resolveMessage('authUsernameLabel', locale, 'ui')}</label>
            <input
              className="auth-input"
              id="username"
              name="username"
              type="text"
              placeholder={resolveMessage('authUsernamePlaceholder', locale, 'ui')}
              value={form.username}
              onChange={handleChange}
              required
              autoComplete="username"
              autoFocus
            />
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="password">{resolveMessage('authPasswordLabel', locale, 'ui')}</label>
            <div className="auth-input-wrap">
              <input
                className="auth-input"
                id="password"
                name="password"
                type={showPw ? 'text' : 'password'}
                placeholder={resolveMessage('authPasswordPlaceholder', locale, 'ui')}
                value={form.password}
                onChange={handleChange}
                required
                autoComplete="current-password"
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
            {loading ? <span className="auth-spinner" /> : resolveMessage('authLoginBtn', locale, 'ui')}
          </button>
        </form>

        <p className="auth-footer">
          {resolveMessage('authNoAccount', locale, 'ui')}<Link to="/register">{resolveMessage('authRegisterLink', locale, 'ui')}</Link>
        </p>
      </div>
    </div>
  )
}
