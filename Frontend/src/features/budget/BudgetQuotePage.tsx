import { useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { useAuthStore } from '../../app/authStore'
import { resolveMessage } from '../../i18n/messages'
import type { AnalyzeResponse, SelectionToBudgetPayload } from '../../types/domain'
import { resolveRenItemName, resolveRenModuleName, resolveRenTier, resolveRenUnit } from '../renovation-selection/catalogI18n'
import { loadSelectionToBudgetPayload } from '../renovation-selection/storage'
import './budgetQuote.css'

const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'

function formatMoney(value: number): string {
  return value.toLocaleString('zh-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function formatArea(value: number): string {
  if (!Number.isFinite(value)) {
    return '0.00'
  }
  return value.toFixed(2)
}

export function BudgetQuotePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { runtimeState } = useUiStore()
  const { isAuthenticated } = useAuthStore()
  const locale = runtimeState.locale
  const activeProjectId = runtimeState.activeProjectId
  const state = location.state as { analysis?: AnalyzeResponse; selectionPayload?: SelectionToBudgetPayload } | null
  const selectionFromRoute = state?.selectionPayload
  const analysisFromRoute = state?.analysis
  const selectionPayload = useMemo(() => {
    if (selectionFromRoute) {
      return selectionFromRoute
    }
    return loadSelectionToBudgetPayload<SelectionToBudgetPayload>(activeProjectId)
  }, [selectionFromRoute, activeProjectId])

  const analysis = useMemo(() => {
    const activeAnalysisKey = `${ACTIVE_ANALYSIS_KEY}-${activeProjectId}`
    if (analysisFromRoute) {
      localStorage.setItem(activeAnalysisKey, JSON.stringify(analysisFromRoute))
      return analysisFromRoute
    }
    const cached = localStorage.getItem(activeAnalysisKey)
    if (!cached) {
      return null
    }
    try {
      return JSON.parse(cached) as AnalyzeResponse
    } catch {
      return null
    }
  }, [analysisFromRoute, activeProjectId])

  useEffect(() => {
    if (selectionPayload) {
      localStorage.setItem(`budget-quote-saved-${activeProjectId}`, '1')
    }
  }, [selectionPayload, activeProjectId])

  if (!selectionPayload) {
    return (
      <section className="portal-card budget-quote-page">
        <h2>{resolveMessage('sideNavBudget', locale, 'ui')}</h2>
        <p>{resolveMessage('budgetNoSelection', locale, 'ui')}</p>
        <button type="button" className="budget-cta" onClick={() => navigate('/renovation-selection')}>
          {resolveMessage('budgetBackToSelection', locale, 'ui')}
        </button>
      </section>
    )
  }

  const rows = selectionPayload.rows
  const totalAreaSqft =
    selectionPayload.total_area.value ?? analysis?.total_area_input ?? analysis?.total_area_sqft ?? 0

  return (
    <section className="budget-quote-page">
      <article className="portal-card">
        <div className="budget-quote-header">
          <div>
            <h2>{resolveMessage('budgetRangeTitle', locale, 'ui')}</h2>
            <p>{resolveMessage('budgetTableHint', locale, 'ui')}</p>
          </div>
        </div>

        {!isAuthenticated && (
          <p style={{ fontSize: '13px', color: 'var(--t-500)', marginBottom: '12px', padding: '8px 12px', background: 'var(--s-subtle)', borderRadius: '8px' }}>
            <a href="/login" style={{ color: 'var(--t-700)', fontWeight: 600 }}>{resolveMessage('budgetLoginLink', locale, 'ui')}</a>{resolveMessage('budgetLoginPrompt', locale, 'ui')}
          </p>
        )}

        <div className="budget-quote-total">
          <div className="budget-quote-total-row">
            <span>{resolveMessage('budgetTotalArea', locale, 'ui')}</span>
            <strong>{formatArea(totalAreaSqft)} {resolveMessage('budgetAreaUnit', locale, 'ui')}</strong>
          </div>
          <div className="budget-quote-total-row">
            <span>{resolveMessage('budgetTotalPrice', locale, 'ui')}</span>
            <strong>
              {formatMoney(selectionPayload.summary.total_amount)} {resolveMessage('budgetCurrencyUnit', locale, 'ui')}
            </strong>
          </div>
        </div>

        <div className="mobile-scroll-region">
          <table className="budget-quote-table">
            <thead>
              <tr>
                <th>{resolveMessage('budgetColModule', locale, 'ui')}</th>
                <th>{resolveMessage('budgetColItem', locale, 'ui')}</th>
                <th>{resolveMessage('budgetColUnit', locale, 'ui')}</th>
                <th>{resolveMessage('budgetColUnitPrice', locale, 'ui')}</th>
                <th>{resolveMessage('budgetColQuantity', locale, 'ui')}</th>
                <th>{resolveMessage('budgetColTier', locale, 'ui')}</th>
                <th>{resolveMessage('budgetColAmount', locale, 'ui')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.option_id}>
                  <td>{resolveRenModuleName(row.module_id, locale)}</td>
                  <td>{resolveRenItemName(row.option_id, locale)}</td>
                  <td>{resolveRenUnit(row.unit, locale)}</td>
                  <td>{formatMoney(row.unit_price)}</td>
                  <td>{row.quantity}</td>
                  <td>{resolveRenTier(row.tier, locale)}</td>
                  <td>{formatMoney(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  )
}
