import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as authClient from '../../services/authClient'
import { useAuthStore } from '../../app/authStore'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './auth.css'

function getPasswordStrength(pw: string): 0 | 1 | 2 | 3 {
  if (pw.length < 6) return 0
  const hasUpper = /[A-Z]/.test(pw)
  const hasNum = /\d/.test(pw)
  const hasSpecial = /[^A-Za-z0-9]/.test(pw)
  const score = [hasUpper, hasNum, hasSpecial].filter(Boolean).length
  return Math.min(score + 1, 3) as 1 | 2 | 3
}

const strengthClass = ['', 'weak', 'fair', 'good'] as const

export default function RegisterPage() {
  const navigate = useNavigate()
  const { setCurrentUser } = useAuthStore()
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [form, setForm] = useState({ username: '', password: '', display_name: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const strength = getPasswordStrength(form.password)

  const strengthLabel = [
    '',
    resolveMessage('authPwWeak', locale, 'ui'),
    resolveMessage('authPwFair', locale, 'ui'),
    resolveMessage('authPwStrong', locale, 'ui'),
  ] as const

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.password.length < 6) {
      setError(resolveMessage('authRegisterErrorMinLength', locale, 'ui'))
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await authClient.register(form)
      setCurrentUser(res.user)
      navigate('/dashboard', { replace: true })
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string }
      if (e.status === 409) {
        setError(resolveMessage('authRegisterErrorConflict', locale, 'ui'))
      } else if (e.status === 422) {
        setError(e.message ?? resolveMessage('authRegisterErrorFormat', locale, 'ui'))
      } else {
        setError(e.message ?? resolveMessage('authRegisterErrorGeneric', locale, 'ui'))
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

        <h1 className="auth-heading">{resolveMessage('authRegisterHeading', locale, 'ui')}</h1>
        <p className="auth-subheading">{resolveMessage('authRegisterSubheading', locale, 'ui')}</p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label className="auth-label" htmlFor="display_name">{resolveMessage('authDisplayNameLabel', locale, 'ui')}</label>
            <input
              className="auth-input"
              id="display_name"
              name="display_name"
              type="text"
              placeholder={resolveMessage('authDisplayNamePlaceholder', locale, 'ui')}
              value={form.display_name}
              onChange={handleChange}
              required
              autoComplete="name"
              autoFocus
            />
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="username">
              {resolveMessage('authUsernameLabel', locale, 'ui')}
              <span style={{ fontWeight: 400, color: 'var(--t-500)', marginLeft: 6 }}>{resolveMessage('authUsernameHint', locale, 'ui')}</span>
            </label>
            <input
              className="auth-input"
              id="username"
              name="username"
              type="text"
              placeholder={resolveMessage('authUsernamePlaceholderReg', locale, 'ui')}
              value={form.username}
              onChange={handleChange}
              required
              autoComplete="username"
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
                placeholder={resolveMessage('authPasswordPlaceholderReg', locale, 'ui')}
                value={form.password}
                onChange={handleChange}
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
            {form.password.length > 0 && (
              <>
                <div className="auth-pw-strength">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`auth-pw-bar ${i <= strength ? strengthClass[strength] : ''}`}
                    />
                  ))}
                </div>
                {strength > 0 && (
                  <p className="auth-pw-hint">{resolveMessage('authPwStrengthLabel', locale, 'ui')}{strengthLabel[strength]}</p>
                )}
              </>
            )}
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button className="auth-btn-primary" type="submit" disabled={loading}>
            {loading ? <span className="auth-spinner" /> : resolveMessage('authRegisterBtn', locale, 'ui')}
          </button>
        </form>

        <p className="auth-footer">
          {resolveMessage('authHasAccount', locale, 'ui')}<Link to="/login">{resolveMessage('authLoginLink', locale, 'ui')}</Link>
        </p>
      </div>
    </div>
  )
}
