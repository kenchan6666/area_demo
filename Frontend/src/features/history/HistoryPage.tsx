import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listAreaRecords, listQuoteRecords, restoreAreaRecord } from '../../services/authClient'
import type { AreaRecord, QuoteRecord } from '../../services/authClient'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './history.css'

type Tab = 'area' | 'quote'

// Per-project key helper — must stay in sync with AreaCalculationPage
function latestAnalysisKey(projectId: string) { return `latest-analysis-result-${projectId}` }

function formatDate(iso: string): string {
  try {
    const d = new Date(iso)
    return d.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

function formatCurrency(val?: number, currency = 'HKD'): string {
  if (val == null) return '—'
  return new Intl.NumberFormat('zh-HK', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val)
}

// ─── CSV helpers ─────────────────────────────────────────────────────────

function downloadCsv(filename: string, rows: string[][]) {
  const content = rows
    .map((row) =>
      row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','),
    )
    .join('\n')
  const bom = '\uFEFF' // UTF-8 BOM so Excel opens Chinese correctly
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function exportAreaRecordCsv(record: AreaRecord) {
  const date = formatDate(record.created_at)
  const rows: string[][] = [
    ['导出时间', date],
    ['文件名', record.floor_plan_filename ?? ''],
    ['总面积 (sq ft)', String(record.total_area_sqft ?? '')],
    ['总面积 (m²)', String(record.total_area_sqm ?? '')],
    ['总面积 (坪)', String(record.total_area_ping ?? '')],
    [],
    ['房间名称', 'sq ft', 'm²', '坪', '占比 (%)'],
  ]
  ;(record.rooms ?? []).forEach((r) => {
    rows.push([
      r.name,
      String(r.area_sqft?.toFixed(2) ?? ''),
      String(r.area_sqm?.toFixed(2) ?? ''),
      String(r.area_ping?.toFixed(2) ?? ''),
      String(r.area_ratio != null ? (r.area_ratio * 100).toFixed(1) : ''),
    ])
  })
  downloadCsv(`area_record_${record.id.slice(0, 8)}.csv`, rows)
}

function exportAreaListCsv(records: AreaRecord[]) {
  const rows: string[][] = [
    ['记录时间', '文件名', '总面积 (sq ft)', '总面积 (m²)', '总面积 (坪)', '房间数'],
  ]
  records.forEach((r) => {
    rows.push([
      formatDate(r.created_at),
      r.floor_plan_filename ?? '',
      String(r.total_area_sqft?.toFixed(2) ?? ''),
      String(r.total_area_sqm?.toFixed(2) ?? ''),
      String(r.total_area_ping?.toFixed(2) ?? ''),
      String(r.rooms?.length ?? 0),
    ])
  })
  downloadCsv(`area_records_${Date.now()}.csv`, rows)
}

function exportQuoteListCsv(records: QuoteRecord[]) {
  const rows: string[][] = [
    ['记录时间', '报价下限 (HKD)', '报价上限 (HKD)', '工种项目数'],
  ]
  records.forEach((r) => {
    rows.push([
      formatDate(r.created_at),
      String(r.total_low ?? ''),
      String(r.total_high ?? ''),
      String(r.line_items?.length ?? 0),
    ])
  })
  downloadCsv(`quote_records_${Date.now()}.csv`, rows)
}

function exportQuoteRecordCsv(record: QuoteRecord) {
  const rows: string[][] = [
    ['导出时间', formatDate(record.created_at)],
    ['报价下限 (HKD)', String(record.total_low ?? '')],
    ['报价上限 (HKD)', String(record.total_high ?? '')],
    [],
    ['房间', '工种', '数量', '单位', '单价下限', '单价上限', '小计下限', '小计上限'],
  ]
  ;(record.line_items ?? []).forEach((item) => {
    rows.push([
      item.room_name ?? '',
      item.category ?? '',
      String(item.quantity ?? ''),
      item.unit ?? '',
      String(item.unit_cost_low ?? ''),
      String(item.unit_cost_high ?? ''),
      String(item.subtotal_low ?? ''),
      String(item.subtotal_high ?? ''),
    ])
  })
  downloadCsv(`quote_record_${record.id.slice(0, 8)}.csv`, rows)
}

// ─── Area Record Card ─────────────────────────────────────────────────────

function AreaRecordCard({
  record,
  onRestore,
  locale,
}: {
  record: AreaRecord
  onRestore: (id: string) => Promise<void>
  locale: ReturnType<typeof useUiStore>['runtimeState']['locale']
}) {
  const [expanded, setExpanded] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const roomCount = record.rooms?.length ?? 0

  async function handleRestore() {
    setRestoring(true)
    try {
      await onRestore(record.id)
    } finally {
      setRestoring(false)
    }
  }

  return (
    <div className="hist-card">
      <div className="hist-card__header" onClick={() => setExpanded((v) => !v)}>
        <div className="hist-card__meta">
          <span className="hist-card__icon">🏠</span>
          <div>
            <p className="hist-card__title">
              {record.floor_plan_filename ?? resolveMessage('historyDefaultFileName', locale, 'ui')}
            </p>
            <p className="hist-card__time">{formatDate(record.created_at)}</p>
          </div>
        </div>
        <div className="hist-card__stats">
          {record.total_area_sqft != null && (
            <span className="hist-stat">
              <strong>{record.total_area_sqft.toFixed(1)}</strong>
              <span>sq ft</span>
            </span>
          )}
          {record.total_area_sqm != null && (
            <span className="hist-stat">
              <strong>{record.total_area_sqm.toFixed(1)}</strong>
              <span>m²</span>
            </span>
          )}
          {roomCount > 0 && (
            <span className="hist-stat">
              <strong>{roomCount}</strong>
              <span>{resolveMessage('historyRoomCount', locale, 'ui')}</span>
            </span>
          )}
          <button className="hist-expand" aria-label={expanded ? resolveMessage('historyCollapse', locale, 'ui') : resolveMessage('historyExpand', locale, 'ui')}>
            {expanded ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="hist-card__body">
          <div className="hist-card__actions">
            {record.analysis_id && (
              <button
                className="hist-action hist-action--primary"
                onClick={handleRestore}
                disabled={restoring}
                title={resolveMessage('historyOpenInAreaCalcTitle', locale, 'ui')}
              >
                {restoring ? resolveMessage('historyOpenInAreaCalcLoading', locale, 'ui') : resolveMessage('historyOpenInAreaCalc', locale, 'ui')}
              </button>
            )}
            <button
              className="hist-action"
              onClick={() => exportAreaRecordCsv(record)}
              title={resolveMessage('historyExportCsvTitle', locale, 'ui')}
            >
              {resolveMessage('historyExportCsv', locale, 'ui')}
            </button>
          </div>

          {record.rooms && record.rooms.length > 0 && (
            <table className="hist-table">
              <thead>
                <tr>
                  <th>{resolveMessage('historyAreaTableRoom', locale, 'ui')}</th>
                  <th>sq ft</th>
                  <th>m²</th>
                  <th>坪</th>
                  <th>{resolveMessage('historyAreaTableRatio', locale, 'ui')}</th>
                </tr>
              </thead>
              <tbody>
                {record.rooms.map((r, i) => (
                  <tr key={i}>
                    <td>{r.name}</td>
                    <td>{r.area_sqft?.toFixed(1) ?? '—'}</td>
                    <td>{r.area_sqm?.toFixed(1) ?? '—'}</td>
                    <td>{r.area_ping?.toFixed(2) ?? '—'}</td>
                    <td>
                      {r.area_ratio != null
                        ? `${(r.area_ratio * 100).toFixed(1)}%`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Quote Record Card ────────────────────────────────────────────────────

function QuoteRecordCard({
  record,
  locale,
}: {
  record: QuoteRecord
  locale: ReturnType<typeof useUiStore>['runtimeState']['locale']
}) {
  const [expanded, setExpanded] = useState(false)
  const currency = 'HKD'
  const itemCount = record.line_items?.length ?? 0

  return (
    <div className="hist-card">
      <div className="hist-card__header" onClick={() => setExpanded((v) => !v)}>
        <div className="hist-card__meta">
          <span className="hist-card__icon">📊</span>
          <div>
            <p className="hist-card__title">{resolveMessage('historyQuoteRecordTitle', locale, 'ui')}</p>
            <p className="hist-card__time">{formatDate(record.created_at)}</p>
          </div>
        </div>
        <div className="hist-card__stats">
          {(record.total_low != null || record.total_high != null) && (
            <span className="hist-stat hist-stat--range">
              <strong>
                {formatCurrency(record.total_low, currency)}
                {' – '}
                {formatCurrency(record.total_high, currency)}
              </strong>
              <span>{currency}</span>
            </span>
          )}
          {itemCount > 0 && (
            <span className="hist-stat">
              <strong>{itemCount}</strong>
              <span>{resolveMessage('historyItemCount', locale, 'ui')}</span>
            </span>
          )}
          <button className="hist-expand" aria-label={expanded ? resolveMessage('historyCollapse', locale, 'ui') : resolveMessage('historyExpand', locale, 'ui')}>
            {expanded ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="hist-card__body">
          <div className="hist-card__actions">
            <button
              className="hist-action"
              onClick={() => exportQuoteRecordCsv(record)}
              title={resolveMessage('historyExportQuoteCsvTitle', locale, 'ui')}
            >
              {resolveMessage('historyExportCsv', locale, 'ui')}
            </button>
          </div>

          {record.line_items && record.line_items.length > 0 && (
            <table className="hist-table">
              <thead>
                <tr>
                  <th>{resolveMessage('historyTableRoom', locale, 'ui')}</th>
                  <th>{resolveMessage('historyTableType', locale, 'ui')}</th>
                  <th>{resolveMessage('historyTableQty', locale, 'ui')}</th>
                  <th>{resolveMessage('historyTableSubLow', locale, 'ui')}</th>
                  <th>{resolveMessage('historyTableSubHigh', locale, 'ui')}</th>
                </tr>
              </thead>
              <tbody>
                {record.line_items.map((item, i) => (
                  <tr key={i}>
                    <td>{item.room_name ?? '—'}</td>
                    <td>{item.category ?? '—'}</td>
                    <td>
                      {item.quantity != null
                        ? `${item.quantity} ${item.unit ?? ''}`
                        : '—'}
                    </td>
                    <td>{formatCurrency(item.subtotal_low, currency)}</td>
                    <td>{formatCurrency(item.subtotal_high, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────

export function HistoryPage() {
  const navigate = useNavigate()
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const activeProjectId = runtimeState.activeProjectId
  const [tab, setTab] = useState<Tab>('area')
  const [areaRecords, setAreaRecords] = useState<AreaRecord[]>([])
  const [quoteRecords, setQuoteRecords] = useState<QuoteRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadAreaRecords = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { records } = await listAreaRecords(50, 0)
      setAreaRecords(records)
    } catch (e) {
      setError(e instanceof Error ? e.message : resolveMessage('historyLoadError', locale, 'ui'))
    } finally {
      setLoading(false)
    }
  }, [locale])

  const loadQuoteRecords = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { records } = await listQuoteRecords(50, 0)
      setQuoteRecords(records)
    } catch (e) {
      setError(e instanceof Error ? e.message : resolveMessage('historyLoadError', locale, 'ui'))
    } finally {
      setLoading(false)
    }
  }, [locale])

  useEffect(() => {
    if (tab === 'area') loadAreaRecords()
    else loadQuoteRecords()
  }, [tab, loadAreaRecords, loadQuoteRecords])

  const handleRestoreArea = useCallback(
    async (recordId: string) => {
      const data = await restoreAreaRecord(recordId)
      const analyzeResponse = {
        analysis_id: data.analysis_id ?? '',
        rooms: data.rooms ?? [],
        original_image_base64: data.original_image_base64 ?? null,
        image_width: data.image_width ?? null,
        image_height: data.image_height ?? null,
        total_area_sqft: data.total_area_sqft ?? 0,
        total_area_ping: data.total_area_ping ?? 0,
        total_area_input: data.total_area_input ?? null,
        mask_base64: null,
        segmentation_mask_base64: null,
        scale_factor: 0,
        analysis_version: 'v1.1',
      }
      try {
        localStorage.setItem(latestAnalysisKey(activeProjectId), JSON.stringify(analyzeResponse))
      } catch {
        // ignore quota
      }
      navigate('/area-calculation')
    },
    [navigate],
  )

  return (
    <section className="hist-page">
      <div className="hist-header">
        <h2 className="hist-title">{resolveMessage('historyTitle', locale, 'ui')}</h2>
        <p className="hist-subtitle">{resolveMessage('historySubtitle', locale, 'ui')}</p>
      </div>

      <div className="hist-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'area'}
          className={`hist-tab${tab === 'area' ? ' hist-tab--active' : ''}`}
          onClick={() => setTab('area')}
        >
          {resolveMessage('historyTabArea', locale, 'ui')}
          {areaRecords.length > 0 && (
            <span className="hist-tab__badge">{areaRecords.length}</span>
          )}
        </button>
        <button
          role="tab"
          aria-selected={tab === 'quote'}
          className={`hist-tab${tab === 'quote' ? ' hist-tab--active' : ''}`}
          onClick={() => setTab('quote')}
        >
          {resolveMessage('historyTabQuote', locale, 'ui')}
          {quoteRecords.length > 0 && (
            <span className="hist-tab__badge">{quoteRecords.length}</span>
          )}
        </button>

        {tab === 'area' && areaRecords.length > 0 && (
          <button
            className="hist-bulk-export"
            onClick={() => exportAreaListCsv(areaRecords)}
            title={resolveMessage('historyExportAllTitle', locale, 'ui')}
          >
            {resolveMessage('historyExportAll', locale, 'ui')}
          </button>
        )}
        {tab === 'quote' && quoteRecords.length > 0 && (
          <button
            className="hist-bulk-export"
            onClick={() => exportQuoteListCsv(quoteRecords)}
            title={resolveMessage('historyExportQuoteTitle', locale, 'ui')}
          >
            {resolveMessage('historyExportAll', locale, 'ui')}
          </button>
        )}
      </div>

      <div className="hist-content" role="tabpanel">
        {loading && (
          <div className="hist-loading">
            <div className="hist-loading__bar" />
            <p>{resolveMessage('historyLoading', locale, 'ui')}</p>
          </div>
        )}

        {!loading && error && (
          <div className="hist-empty hist-empty--error">
            <span>⚠️</span>
            <p>{error}</p>
            <button
              className="hist-retry"
              onClick={() =>
                tab === 'area' ? loadAreaRecords() : loadQuoteRecords()
              }
            >
              {resolveMessage('historyRetry', locale, 'ui')}
            </button>
          </div>
        )}

        {!loading && !error && tab === 'area' && (
          areaRecords.length === 0 ? (
            <div className="hist-empty">
              <span>📐</span>
              <p>{resolveMessage('historyEmptyArea', locale, 'ui')}</p>
              <p className="hist-empty__sub">{resolveMessage('historyEmptyAreaSub', locale, 'ui')}</p>
              <button className="hist-cta" onClick={() => navigate('/area-calculation')}>
                {resolveMessage('historyGoAnalyze', locale, 'ui')}
              </button>
            </div>
          ) : (
            <div className="hist-list">
              {areaRecords.map((r) => (
                <AreaRecordCard key={r.id} record={r} onRestore={handleRestoreArea} locale={locale} />
              ))}
            </div>
          )
        )}

        {!loading && !error && tab === 'quote' && (
          quoteRecords.length === 0 ? (
            <div className="hist-empty">
              <span>💰</span>
              <p>{resolveMessage('historyEmptyQuote', locale, 'ui')}</p>
              <p className="hist-empty__sub">{resolveMessage('historyEmptyQuoteSub', locale, 'ui')}</p>
              <button className="hist-cta" onClick={() => navigate('/budget')}>
                {resolveMessage('historyGoQuote', locale, 'ui')}
              </button>
            </div>
          ) : (
            <div className="hist-list">
              {quoteRecords.map((r) => (
                <QuoteRecordCard key={r.id} record={r} locale={locale} />
              ))}
            </div>
          )
        )}
      </div>
    </section>
  )
}
