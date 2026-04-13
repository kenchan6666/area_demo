import { useCallback, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AnalyzeResponse, PersistedRenovationState, RenovationQuoteLineItem } from '../../types/domain'
import { buildRoomModules } from './renovationData'
import { FixedModuleSection } from './components/FixedModuleSection'
import { RoomModuleSection } from './components/RoomModuleSection'
import './renovationSelection.css'

const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'
const RENOVATION_KEY_PREFIX = 'renovation-selection-'

function makeStorageKey(analysisId: string) {
  return `${RENOVATION_KEY_PREFIX}${analysisId}`
}

function formatMoney(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}

function resolveAnalysis(analysisFromRoute: AnalyzeResponse | undefined): AnalyzeResponse | null {
  if (analysisFromRoute) {
    try { localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(analysisFromRoute)) } catch { /* ignore */ }
    return analysisFromRoute
  }
  try {
    const cached = localStorage.getItem(ACTIVE_ANALYSIS_KEY)
    if (!cached) return null
    return JSON.parse(cached) as AnalyzeResponse
  } catch {
    return null
  }
}

function loadPersistedState(analysisId: string): Pick<PersistedRenovationState, 'checkedItems' | 'unitPreference'> | null {
  try {
    const raw = localStorage.getItem(makeStorageKey(analysisId))
    if (!raw) return null
    const saved = JSON.parse(raw) as PersistedRenovationState
    if (saved.analysis_id !== analysisId) return null
    return { checkedItems: saved.checkedItems ?? {}, unitPreference: saved.unitPreference ?? 'sqm' }
  } catch {
    return null
  }
}

export function RenovationSelectionPage() {
  const navigate = useNavigate()
  const location = useLocation()

  const analysisFromRoute = (location.state as { analysis?: AnalyzeResponse } | null)?.analysis

  // Compute analysis synchronously (also caches to localStorage)
  const analysis = useMemo(() => resolveAnalysis(analysisFromRoute), [analysisFromRoute])

  // Lazy initializers read localStorage only once at mount — avoids set-state-in-effect
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    const a = resolveAnalysis(analysisFromRoute)
    if (!a?.analysis_id) return {}
    return loadPersistedState(a.analysis_id)?.checkedItems ?? {}
  })

  const [unitPreference, setUnitPreference] = useState<'sqm' | 'sqft'>(() => {
    const a = resolveAnalysis(analysisFromRoute)
    if (!a?.analysis_id) return 'sqm'
    return loadPersistedState(a.analysis_id)?.unitPreference ?? 'sqm'
  })

  const persistTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const persistState = useCallback(
    (items: Record<string, boolean>, unit: 'sqm' | 'sqft') => {
      if (!analysis?.analysis_id) return
      const analysisId = analysis.analysis_id
      if (persistTimerRef.current) clearTimeout(persistTimerRef.current)
      persistTimerRef.current = setTimeout(() => {
        const payload: PersistedRenovationState = {
          analysis_id: analysisId,
          checkedItems: items,
          unitPreference: unit,
          savedAt: Date.now(),
        }
        try { localStorage.setItem(makeStorageKey(analysisId), JSON.stringify(payload)) } catch { /* ignore */ }
      }, 300)
    },
    [analysis],
  )

  const handleToggle = useCallback(
    (key: string, checked: boolean) => {
      setCheckedItems((prev) => {
        const next = { ...prev, [key]: checked }
        persistState(next, unitPreference)
        return next
      })
    },
    [persistState, unitPreference],
  )

  const handleUnitToggle = useCallback(
    (unit: 'sqm' | 'sqft') => {
      setUnitPreference(unit)
      persistState(checkedItems, unit)
    },
    [checkedItems, persistState],
  )

  const modules = useMemo(() => (analysis ? buildRoomModules(analysis) : []), [analysis])
  const fixedModules = useMemo(() => modules.filter((m) => m.roomIndex === -1), [modules])
  const roomModules = useMemo(() => modules.filter((m) => m.roomIndex !== -1), [modules])

  const { totalPrice, checkedCount } = useMemo(() => {
    let total = 0
    let count = 0
    for (const mod of modules) {
      for (const item of mod.items) {
        const key = `${mod.moduleKey}:${item.id}`
        if (checkedItems[key]) {
          const qty = item.basis === 'per_sqm' ? mod.roomAreaSqm : 1
          total += Math.round(qty * item.clientUnitPrice)
          count++
        }
      }
    }
    return { totalPrice: total, checkedCount: count }
  }, [modules, checkedItems])

  const buildQuoteItems = useCallback((): RenovationQuoteLineItem[] => {
    const items: RenovationQuoteLineItem[] = []
    for (const mod of modules) {
      for (const item of mod.items) {
        const key = `${mod.moduleKey}:${item.id}`
        if (checkedItems[key]) {
          const quantity = item.basis === 'per_sqm' ? mod.roomAreaSqm : 1
          items.push({
            sectionName: mod.sectionName,
            roomName: mod.roomName,
            itemName: item.name,
            unit: item.unit,
            quantity,
            unitPrice: item.clientUnitPrice,
            totalPrice: Math.round(quantity * item.clientUnitPrice),
            basis: item.basis,
          })
        }
      }
    }
    return items
  }, [modules, checkedItems])

  const handleGenerateQuote = useCallback(() => {
    if (checkedCount === 0 || !analysis) return
    navigate('/budget', { state: { analysis, renovationItems: buildQuoteItems() } })
  }, [analysis, buildQuoteItems, checkedCount, navigate])

  if (!analysis) {
    return (
      <section className="portal-card renovation-page">
        <h2>装修选项</h2>
        <p style={{ color: 'var(--t-500)', fontSize: '0.88rem' }}>
          请先完成平面图分析，再进入装修选项页。
        </p>
        <button
          type="button"
          className="renovation-cta-btn"
          style={{ marginTop: 8, width: 'fit-content' }}
          onClick={() => navigate('/area-calculation')}
        >
          前往面积分析
        </button>
      </section>
    )
  }

  const hasRoomModules = roomModules.length > 0

  return (
    <section className="renovation-page">
      {/* Page header */}
      <article className="portal-card">
        <div className="renovation-header">
          <div>
            <h2>装修选项</h2>
            <p>勾选所需工程项目，系统将根据平面图分析面积自动计算费用。</p>
          </div>
          <div className="renovation-unit-switch">
            <button
              type="button"
              className={unitPreference === 'sqm' ? 'active' : ''}
              onClick={() => handleUnitToggle('sqm')}
            >
              元/平方米
            </button>
            <button
              type="button"
              className={unitPreference === 'sqft' ? 'active' : ''}
              onClick={() => handleUnitToggle('sqft')}
            >
              元/平方尺
            </button>
          </div>
        </div>

        <div className="renovation-summary-bar">
          <span>已选 {checkedCount} 个工程项目</span>
          <div className="renovation-summary-total">
            <strong>¥ {formatMoney(totalPrice)}</strong>
            <em>元（人民币）</em>
          </div>
        </div>
      </article>

      {/* Fixed modules — top */}
      <p className="reno-group-label">全屋固定工程</p>
      {fixedModules.map((mod) => (
        <FixedModuleSection
          key={mod.moduleKey}
          module={mod}
          checkedItems={checkedItems}
          unitPreference={unitPreference}
          onToggle={handleToggle}
        />
      ))}

      {/* Room modules */}
      {hasRoomModules ? (
        <>
          <p className="reno-group-label">按房间工程</p>
          {roomModules.map((mod) => (
            <RoomModuleSection
              key={mod.moduleKey}
              module={mod}
              checkedItems={checkedItems}
              unitPreference={unitPreference}
              onToggle={handleToggle}
            />
          ))}
        </>
      ) : (
        <div className="reno-empty-state portal-card">
          <p>未能从分析结果中识别具体房间类型，请参考上方全屋工程项目进行选择。</p>
        </div>
      )}

      {/* CTA */}
      <div className="renovation-cta-bar">
        <p className="reno-cta-hint">
          已选 <strong>{checkedCount} 项</strong>，合计 <strong>¥ {formatMoney(totalPrice)}</strong>
        </p>
        <button
          type="button"
          className="renovation-cta-btn"
          disabled={checkedCount === 0}
          onClick={handleGenerateQuote}
        >
          生成报价 →
        </button>
      </div>
    </section>
  )
}
