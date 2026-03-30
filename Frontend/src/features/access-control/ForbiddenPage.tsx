import { Link, useLocation } from 'react-router-dom'

import { resolveForbiddenReason } from './forbiddenReasons'

type ForbiddenPageProps = {
  reason?: string
}

export function ForbiddenPage({ reason = 'Insufficient scope or role permissions.' }: ForbiddenPageProps) {
  const location = useLocation()
  const reasonCode = new URLSearchParams(location.search).get('reason')
  const resolvedReason = resolveForbiddenReason(reasonCode)

  return (
    <section className="forbidden-card" data-testid="forbidden-page">
      <span className="forbidden-code">{resolvedReason.code.replaceAll('_', ' ')}</span>
      <h2>未授權存取</h2>
      <p>{resolvedReason.title}</p>
      <p>{reason === 'Insufficient scope or role permissions.' ? resolvedReason.detail : reason}</p>
      <p className="forbidden-reason-note">Reason: {reasonCode ?? resolvedReason.code}</p>
      <div className="forbidden-actions">
        <Link to="/dashboard">Return to dashboard</Link>
        <Link to="/dashboard?reauth=1">Re-authenticate</Link>
        <Link to="/portal/owner/support">Support Center</Link>
      </div>
    </section>
  )
}
