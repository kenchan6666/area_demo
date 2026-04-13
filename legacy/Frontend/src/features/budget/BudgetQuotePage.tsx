import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { resolveFeatureCatalogMessage } from '../../i18n/featureCatalog'
import { resolveMessage } from '../../i18n/messages'
import type { AnalyzeResponse, AnalyzeRoom, RenovationQuoteLineItem, SupportedLocale } from '../../types/domain'
import '../renovation/renovationSelection.css'
import './budgetQuote.css'

type BudgetLevel = 'low' | 'medium' | 'high'
type RoomType = 'living_dining' | 'kitchen' | 'bedroom' | 'bathroom'

type UnitRange = { min: number; max: number }
type RoomQuoteRow = {
  roomName: string
  roomType: RoomType | 'unknown'
  areaSqft: number
  unitRange?: UnitRange
  amountRange?: UnitRange
}

function getRoomTypeLabel(roomType: RoomType, locale: SupportedLocale) {
  switch (roomType) {
    case 'living_dining':
      return resolveFeatureCatalogMessage('roomTypeLivingDining', locale)
    case 'kitchen':
      return resolveFeatureCatalogMessage('roomTypeKitchen', locale)
    case 'bedroom':
      return resolveFeatureCatalogMessage('roomTypeBedroom', locale)
    case 'bathroom':
      return resolveFeatureCatalogMessage('roomTypeBathroom', locale)
    default:
      return roomType
  }
}

const UNIT_PRICE_DICT: Record<RoomType, Record<BudgetLevel, UnitRange>> = {
  living_dining: {
    low: { min: 300, max: 500 },
    medium: { min: 500, max: 800 },
    high: { min: 800, max: 1200 },
  },
  kitchen: {
    low: { min: 800, max: 1200 },
    medium: { min: 1200, max: 1800 },
    high: { min: 1800, max: 2500 },
  },
  bedroom: {
    low: { min: 400, max: 600 },
    medium: { min: 600, max: 900 },
    high: { min: 1800, max: 2500 },
  },
  bathroom: {
    low: { min: 900, max: 1300 },
    medium: { min: 900, max: 1400 },
    high: { min: 1300, max: 1800 },
  },
}
const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'

function normalizeName(value: string): string {
  return (value || '').toLowerCase().replace(/[\s_-]/g, '')
}

function detectRoomType(roomName: string): RoomType | 'unknown' {
  const name = normalizeName(roomName)
  if (
    name.includes('客飯廳') ||
    name.includes('客厅') ||
    name.includes('livinganddining') ||
    name.includes('living') ||
    name.includes('dining')
  ) {
    return 'living_dining'
  }
  if (name.includes('廚房') || name.includes('厨房') || name.includes('kitchen') || name.includes('kit')) {
    return 'kitchen'
  }
  if (
    name.includes('masterbed') ||
    name.includes('bedroom') ||
    name.includes('sleep') ||
    name.includes('睡房') ||
    name.includes('床房') ||
    name.includes('臥室') ||
    name.includes('卧室') ||
    name.includes('bed')
  ) {
    return 'bedroom'
  }
  if (name.includes('bathroom') || name.includes('bath') || name.includes('廁所') || name.includes('卫生间')) {
    return 'bathroom'
  }
  return 'unknown'
}

function formatMoney(value: number): string {
  return value.toLocaleString('zh-HK', { maximumFractionDigits: 0 })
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
  const [level, setLevel] = useState<BudgetLevel>('medium')

  const routeState = location.state as { analysis?: AnalyzeResponse; renovationItems?: RenovationQuoteLineItem[] } | null
  const analysisFromRoute = routeState?.analysis
  const renovationItems = routeState?.renovationItems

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

  const rows = useMemo<RoomQuoteRow[]>(() => {
    const rooms: AnalyzeRoom[] = analysis?.rooms ?? []
    return rooms.map((room) => {
      const roomType = detectRoomType(room.name)
      const areaSqft = room.area_sqft ?? 0
      if (roomType === 'unknown') {
        return { roomName: room.name, roomType, areaSqft }
      }
      const unitRange = UNIT_PRICE_DICT[roomType][level]
      return {
        roomName: room.name,
        roomType,
        areaSqft,
        unitRange,
        amountRange: {
          min: Math.round(areaSqft * unitRange.min),
          max: Math.round(areaSqft * unitRange.max),
        },
      }
    })
  }, [analysis, level])

  const total = useMemo(() => {
    return rows.reduce(
      (acc, row) => {
        if (!row.amountRange) {
          return acc
        }
        return {
          min: acc.min + row.amountRange.min,
          max: acc.max + row.amountRange.max,
        }
      },
      { min: 0, max: 0 },
    )
  }, [rows])
  const totalAreaSqft = analysis?.total_area_input ?? analysis?.total_area_sqft ?? 0

  if (!analysis) {
    return (
      <section className="portal-card budget-quote-page">
        <h2>{resolveMessage('sideNavBudget', locale, 'ui')}</h2>
        <p>{resolveMessage('budgetMissingAnalysis', locale, 'ui')}</p>
        <button type="button" className="budget-cta" onClick={() => navigate('/area-calculation')}>
          {resolveMessage('budgetBackToAreaCalc', locale, 'ui')}
        </button>
      </section>
    )
  }

  // Renovation detail mode — when coming from RenovationSelectionPage
  if (renovationItems && renovationItems.length > 0) {
    const grandTotal = renovationItems.reduce((sum, r) => sum + r.totalPrice, 0)

    const grouped = renovationItems.reduce<Record<string, RenovationQuoteLineItem[]>>((acc, item) => {
      const groupKey = item.roomName ? `${item.sectionName}（${item.roomName}）` : item.sectionName
      if (!acc[groupKey]) acc[groupKey] = []
      acc[groupKey].push(item)
      return acc
    }, {})

    return (
      <section className="budget-quote-page">
        <article className="portal-card">
          <div className="budget-quote-header">
            <div>
              <h2>装修报价明细</h2>
              <p className="reno-detail-mode-header">
                以下明细根据装修选项页的勾选结果与平面图分析面积自动生成。
              </p>
            </div>
            <button
              type="button"
              className="budget-level-switch"
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: '0.84rem', color: 'var(--t-500)' }}
              onClick={() => navigate(-1)}
            >
              ← 返回修改选项
            </button>
          </div>

          <div className="budget-quote-total" style={{ marginTop: 14 }}>
            <div className="budget-quote-total-row">
              <span>已选工程项目</span>
              <strong>{renovationItems.length} 项</strong>
            </div>
            <div className="budget-quote-total-row">
              <span>合计（人民币）</span>
              <strong style={{ color: '#1a6b3a', fontSize: '1.05rem' }}>
                ¥ {grandTotal.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}
              </strong>
            </div>
          </div>

          <div className="mobile-scroll-region">
            {Object.entries(grouped).map(([groupKey, items]) => {
              const groupTotal = items.reduce((s, i) => s + i.totalPrice, 0)
              return (
                <div key={groupKey} className="reno-detail-section-group">
                  <div className="reno-detail-section-title">
                    {groupKey}
                    <span style={{ float: 'right', fontWeight: 400, color: 'var(--t-500)' }}>
                      小计 ¥ {groupTotal.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                  <table className="reno-detail-table">
                    <thead>
                      <tr>
                        <th>项目名称</th>
                        <th>单位</th>
                        <th>数量</th>
                        <th>单价（元）</th>
                        <th>小计（元）</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={`${groupKey}-${idx}`}>
                          <td>{item.itemName}</td>
                          <td>{item.unit}</td>
                          <td>{item.basis === 'per_sqm' ? item.quantity.toFixed(2) : '1'}</td>
                          <td>{item.unitPrice.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}</td>
                          <td>¥ {item.totalPrice.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            })}
            <div className="reno-detail-total-row">
              <span>总计（{renovationItems.length} 项）</span>
              <strong>¥ {grandTotal.toLocaleString('zh-CN', { maximumFractionDigits: 0 })} 元</strong>
            </div>
          </div>
        </article>
      </section>
    )
  }

  return (
    <section className="budget-quote-page">
      <article className="portal-card">
        <div className="budget-quote-header">
          <div>
            <h2>{resolveMessage('budgetRangeTitle', locale, 'ui')}</h2>
            <p>{resolveMessage('budgetRangeIntro', locale, 'ui')}</p>
          </div>
          <div className="budget-level-switch">
            <button type="button" className={level === 'low' ? 'active' : ''} onClick={() => setLevel('low')}>
              {resolveMessage('budgetTierLow', locale, 'ui')}
            </button>
            <button type="button" className={level === 'medium' ? 'active' : ''} onClick={() => setLevel('medium')}>
              {resolveMessage('budgetTierMedium', locale, 'ui')}
            </button>
            <button type="button" className={level === 'high' ? 'active' : ''} onClick={() => setLevel('high')}>
              {resolveMessage('budgetTierHigh', locale, 'ui')}
            </button>
          </div>
        </div>

        <div className="budget-quote-total">
          <div className="budget-quote-total-row">
            <span>{resolveMessage('budgetTotalArea', locale, 'ui')}</span>
            <strong>{formatArea(totalAreaSqft)} 尺</strong>
          </div>
          <div className="budget-quote-total-row">
            <span>{resolveMessage('budgetTotalPrice', locale, 'ui')} ({level})</span>
            <strong>
              {formatMoney(total.min)} - {formatMoney(total.max)} HKD
            </strong>
          </div>
        </div>

        <div className="mobile-scroll-region">
          <table className="budget-quote-table">
            <thead>
              <tr>
                <th>{resolveMessage('budgetTableRoom', locale, 'ui')}</th>
                <th>{resolveMessage('budgetTableType', locale, 'ui')}</th>
                <th>{resolveMessage('budgetTableArea', locale, 'ui')}</th>
                <th>{resolveMessage('budgetUnitPriceRange', locale, 'ui')}</th>
                <th>{resolveMessage('budgetRoomPriceRange', locale, 'ui')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.roomName}-${row.areaSqft}`}>
                  <td>{row.roomName}</td>
                  <td>{row.roomType === 'unknown' ? resolveMessage('budgetUnmatchedType', locale, 'ui') : getRoomTypeLabel(row.roomType, locale)}</td>
                  <td>{row.areaSqft.toFixed(2)}</td>
                  <td>
                    {row.unitRange
                      ? `${formatMoney(row.unitRange.min)} - ${formatMoney(row.unitRange.max)}`
                      : '-'}
                  </td>
                  <td>
                    {row.amountRange
                      ? `${formatMoney(row.amountRange.min)} - ${formatMoney(row.amountRange.max)}`
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  )
}
