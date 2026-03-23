import { useMemo, useState } from 'react'
import './App.css'

type Role = 'owner' | 'contractor' | 'cs-lawyer' | 'admin'
type Risk = 'safe' | 'warning' | 'critical'

const roleLabels: Record<Role, string> = {
  owner: 'Owner',
  contractor: 'Contractor',
  'cs-lawyer': 'CS/Lawyer',
  admin: 'Admin',
}

const roleMenus: Record<Role, string[]> = {
  owner: ['Dashboard', 'Budget', 'Progress', 'Floor Plan', 'Evidence'],
  contractor: ['Dashboard', 'Assigned Projects', 'Progress', 'Profile'],
  'cs-lawyer': ['Dashboard', 'Cases', 'Evidence Review', 'Chat Records'],
  admin: ['Dashboard', 'Governance', 'Risk Center', 'Audit Trail'],
}

const riskText: Record<Risk, string> = {
  safe: 'All tracked metrics are within expected renovation baseline.',
  warning: 'Schedule drift detected. Confirmation and mitigation are required.',
  critical: 'Budget or timeline exceeds red threshold. Immediate owner action required.',
}

function App() {
  const [role, setRole] = useState<Role>('owner')
  const [risk, setRisk] = useState<Risk>('warning')
  const [locale, setLocale] = useState<'zh-HK' | 'en' | 'zh-CN'>('zh-HK')
  const [lockedBudget, setLockedBudget] = useState(true)

  const riskClass = useMemo(() => `risk-${risk}`, [risk])

  const roleNotice = useMemo(() => {
    if (role === 'contractor' && risk === 'critical') {
      return 'Red-risk contractor: New quote and acceptance actions are hidden.'
    }

    if (role === 'contractor') {
      return 'Contractor scope: only assigned project modules are visible.'
    }

    if (role === 'admin') {
      return 'Admin scope: platform and regional governance modules are enabled.'
    }

    if (role === 'cs-lawyer') {
      return 'CS/Lawyer scope: case-bound records with evidence-first navigation.'
    }

    return 'Owner scope: full project visibility with budget and progress controls.'
  }, [role, risk])

  const legalLocaleNote =
    locale === 'zh-HK'
      ? 'Legal and risk copy is shown in zh-HK as required.'
      : 'Legal and risk copy remains zh-HK; selected locale applies to supporting UI only.'

  return (
    <div className="portal-shell">
      <header className="top-nav">
        <div className="brand-block">
          <p className="eyebrow">Prototype Review Build</p>
          <h1>ActionPro-P Hong Kong Portal</h1>
        </div>
        <div className="top-controls">
          <div className="control-group">
            <span>Role</span>
            <div className="segmented">
              {(Object.keys(roleLabels) as Role[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={item === role ? 'active' : ''}
                  onClick={() => setRole(item)}
                >
                  {roleLabels[item]}
                </button>
              ))}
            </div>
          </div>
          <div className="control-group">
            <span>Locale</span>
            <select value={locale} onChange={(event) => setLocale(event.target.value as 'zh-HK' | 'en' | 'zh-CN')}>
              <option value="zh-HK">zh-HK</option>
              <option value="en">en</option>
              <option value="zh-CN">zh-CN</option>
            </select>
          </div>
        </div>
      </header>

      <div className="layout-grid">
        <aside className="left-nav">
          <h2>{roleLabels[role]} Menu</h2>
          <ul>
            {roleMenus[role].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="scope-note">{roleNotice}</p>
        </aside>

        <main className="main-content">
          <section className={`risk-banner ${riskClass}`}>
            <div>
              <p className="eyebrow">Live Risk Signal</p>
              <strong>
                {risk === 'safe' && 'Green'}
                {risk === 'warning' && 'Orange'}
                {risk === 'critical' && 'Red'}
                {' '}State
              </strong>
              <p>{riskText[risk]}</p>
            </div>
            <div className="segmented risk-switcher">
              {(['safe', 'warning', 'critical'] as Risk[]).map((state) => (
                <button
                  key={state}
                  type="button"
                  className={state === risk ? 'active' : ''}
                  onClick={() => setRisk(state)}
                >
                  {state}
                </button>
              ))}
            </div>
          </section>

          <section className="card-grid">
            <article className="portal-card">
              <h3>Gantt Progress Snapshot</h3>
              <p>Phase B is delayed 3 days. Next milestone requires owner confirmation.</p>
              <div className="status-row">
                <span className="status-pill warning">Delay Warning</span>
                <span className="metric">p95 load target: 3.0s / 4G</span>
              </div>
            </article>

            <article className="portal-card">
              <h3>Budget Protection</h3>
              <p>
                Current variance: 22.4% against reference baseline.
                {lockedBudget ? ' Budget is locked for owner approval.' : ' Budget edits are currently enabled.'}
              </p>
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={lockedBudget}
                  onChange={() => setLockedBudget((value) => !value)}
                />
                <span>Lock budget for extra-work confirmation</span>
              </label>
            </article>

            <article className="portal-card">
              <h3>Evidence Integrity</h3>
              <p>Contracts, progress uploads, and chat records show tamper-proof markers.</p>
              <ul className="meta-list">
                <li>Timestamp: 2026-03-19 14:38 HKT</li>
                <li>Integrity hash: 5F98-C2A4-9981-AE76</li>
                <li>Retention: 7 years exportable audit trail</li>
              </ul>
            </article>

            <article className="portal-card">
              <h3>Localization and Session Policy</h3>
              <p>{legalLocaleNote}</p>
              <ul className="meta-list">
                <li>Idle timeout: 30 minutes with re-authentication</li>
                <li>Monthly availability target: 99.5%</li>
                <li>Mobile baseline: 375x812 with 44px tap targets</li>
              </ul>
            </article>
          </section>
        </main>

        <aside className="right-tools">
          <h2>Quick Tools</h2>
          <button type="button">AI Acceptance</button>
          <button type="button">Floor Plan</button>
          <button type="button">Chatbot</button>
          <button type="button">Export Evidence</button>
          <p>Prototype mode: role fixtures and visual states only.</p>
        </aside>
      </div>
    </div>
  )
}

export default App
