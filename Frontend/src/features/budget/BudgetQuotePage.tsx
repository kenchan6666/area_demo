import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import type { AnalyzeResponse, SelectionToBudgetPayload } from '../../types/domain'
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
  const locale = runtimeState.locale
  const state = location.state as { analysis?: AnalyzeResponse; selectionPayload?: SelectionToBudgetPayload } | null
  const selectionFromRoute = state?.selectionPayload
  const analysisFromRoute = state?.analysis
  const selectionPayload = useMemo(() => {
    if (selectionFromRoute) {
      return selectionFromRoute
    }
    return loadSelectionToBudgetPayload<SelectionToBudgetPayload>()
  }, [selectionFromRoute])

  const analysis = useMemo(() => {
    if (analysisFromRoute) {
      localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(analysisFromRoute))
      return analysisFromRoute
    }
    const cached = localStorage.getItem(ACTIVE_ANALYSIS_KEY)
    if (!cached) {
      return null
    }
    try {
      return JSON.parse(cached) as AnalyzeResponse
    } catch {
      return null
    }
  }, [analysisFromRoute])

  if (!selectionPayload) {
    return (
      <section className="portal-card budget-quote-page">
        <h2>{resolveMessage('sideNavBudget', locale, 'ui')}</h2>
        <p>未找到选择装修结果，请先完成“选择装修”后再进入报价页。</p>
        <button type="button" className="budget-cta" onClick={() => navigate('/renovation-selection')}>
          返回选择装修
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
            <p>仅显示已勾选且数量大于 0 的项目，金额按客户价计算。</p>
          </div>
        </div>

        <div className="budget-quote-total">
          <div className="budget-quote-total-row">
            <span>{resolveMessage('budgetTotalArea', locale, 'ui')}</span>
            <strong>{formatArea(totalAreaSqft)} 尺</strong>
          </div>
          <div className="budget-quote-total-row">
            <span>{resolveMessage('budgetTotalPrice', locale, 'ui')}</span>
            <strong>
              {formatMoney(selectionPayload.summary.total_amount)} HKD
            </strong>
          </div>
        </div>

        <div className="mobile-scroll-region">
          <table className="budget-quote-table">
            <thead>
              <tr>
                <th>模块</th>
                <th>项目</th>
                <th>单位</th>
                <th>单价</th>
                <th>数量</th>
                <th>档位</th>
                <th>金额</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.option_id}>
                  <td>{row.module_name}</td>
                  <td>{row.item_name}</td>
                  <td>{row.unit}</td>
                  <td>{formatMoney(row.unit_price)}</td>
                  <td>{row.quantity}</td>
                  <td>{row.tier}</td>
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
