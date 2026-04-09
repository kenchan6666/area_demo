import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { AnalyzeResponse, SelectionToBudgetPayload } from '../../types/domain'
import { ModuleSection } from './components/ModuleSection'
import { ACTIVE_ANALYSIS_KEY, FIXED_MODULES } from './constants'
import { QUOTE_CATALOG } from './data/quoteCatalog'
import { computeInitialQuantity, summarizeSelection } from './pricingEngine'
import { toSelectionToBudgetPayload } from './payloadMapper'
import { resolveRoomModuleKey } from './roomAliasMap'
import { loadSelectionDraft, saveSelectionDraft, saveSelectionToBudgetPayload } from './storage'
import type { ModuleKey, RenovationModuleDefinition, RenovationSelectionItem, SelectionDraft } from './types'
import './renovationSelection.css'

function getAnalysisFromRouteOrStorage(maybe: AnalyzeResponse | null): AnalyzeResponse | null {
  if (maybe) return maybe
  const raw = localStorage.getItem(ACTIVE_ANALYSIS_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AnalyzeResponse
  } catch {
    return null
  }
}

function roomTitle(moduleKey: ModuleKey): string {
  switch (moduleKey) {
    case 'living_dining':
      return '客厅餐厅'
    case 'master_bed':
      return '主卧'
    case 'secondary_bed':
      return '次卧'
    case 'kitchen':
      return '厨房'
    case 'bathroom':
      return '卫生间'
    case 'balcony':
      return '阳台'
    case 'pending_confirmation':
      return '待确认映射'
    default:
      return moduleKey
  }
}

function buildDraftFromAnalysis(analysis: AnalyzeResponse): SelectionDraft {
  const roomAreas = {} as Record<ModuleKey, number>
  const unresolvedRoomNames: string[] = []
  const roomModules: RenovationModuleDefinition[] = []

  for (const room of analysis.rooms) {
    const result = resolveRoomModuleKey(room.name)
    if (!result.moduleKey) {
      unresolvedRoomNames.push(room.name)
      continue
    }

    roomAreas[result.moduleKey] = (roomAreas[result.moduleKey] ?? 0) + (room.area_sqft ?? 0)
    if (!roomModules.some((module) => module.key === result.moduleKey)) {
      roomModules.push({
        key: result.moduleKey,
        title: roomTitle(result.moduleKey),
        type: 'room',
        areaScope: 'room_area',
        defaultSelected: false,
      })
    }
  }

  const modules = [...FIXED_MODULES, ...roomModules]
  const items: RenovationSelectionItem[] = QUOTE_CATALOG.filter((item) =>
    modules.some((module) => module.key === item.moduleKey),
  ).map((item) => {
    const module = modules.find((candidate) => candidate.key === item.moduleKey)
    const selected = module?.defaultSelected ?? false
    return {
      ...item,
      selected,
      tier: 'medium',
      quantity: computeInitialQuantity(item, item.moduleKey, analysis, roomAreas),
    }
  })

  return { analysis, items, unresolvedRoomNames }
}

export function RenovationSelectionPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const routeState = location.state as { analysis?: AnalyzeResponse } | null
  const analysis = useMemo(
    () => getAnalysisFromRouteOrStorage(routeState?.analysis ?? null),
    [routeState?.analysis],
  )
  const [draft, setDraft] = useState<SelectionDraft | null>(() => {
    if (!analysis) return null
    const cached = loadSelectionDraft()
    if (cached?.analysis.analysis_id === analysis.analysis_id) {
      return cached
    }
    return buildDraftFromAnalysis(analysis)
  })

  useEffect(() => {
    if (draft) saveSelectionDraft(draft)
  }, [draft])

  const summary = useMemo(() => summarizeSelection(draft?.items ?? []), [draft])

  const grouped = useMemo(() => {
    const map = new Map<ModuleKey, RenovationSelectionItem[]>()
    for (const item of draft?.items ?? []) {
      const list = map.get(item.moduleKey) ?? []
      list.push(item)
      map.set(item.moduleKey, list)
    }
    return map
  }, [draft])

  if (!draft) {
    return (
      <section className="portal-card renovation-selection-page">
        <h2>选择装修</h2>
        <p>未找到面积分析结果，请先回到面积计算页面。</p>
        <button type="button" className="budget-cta" onClick={() => navigate('/area-calculation')}>
          返回面积计算
        </button>
      </section>
    )
  }

  const allModules: Array<{ key: ModuleKey; title: string }> = [
    { key: 'direct_cost', title: '直接费用' },
    { key: 'water', title: '水工程' },
    { key: 'electric', title: '电工程' },
    ...(['living_dining', 'master_bed', 'secondary_bed', 'kitchen', 'bathroom', 'balcony'] as ModuleKey[])
      .filter((key) => (grouped.get(key) ?? []).length > 0)
      .map((key) => ({ key, title: roomTitle(key) })),
  ]

  const handleUpdate = (itemId: string, next: RenovationSelectionItem) => {
    setDraft((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        items: prev.items.map((item) => (item.id === itemId ? next : item)),
      }
    })
  }

  const handleGoBudget = () => {
    const payload: SelectionToBudgetPayload = toSelectionToBudgetPayload(draft.analysis, draft.items)
    saveSelectionToBudgetPayload(payload)
    navigate('/budget', { state: { selectionPayload: payload } })
  }

  return (
    <section className="renovation-selection-page">
      <article className="portal-card">
        <h2>选择装修</h2>
        <p>
          固定模块（直接费用、水工程、电工程）与识别房间模块已加载。档位仅记录偏好，不影响当前价格。
        </p>
        <div className="ren-summary-grid">
          <div>
            <span>已勾选项目</span>
            <strong>{summary.selectedCount}</strong>
          </div>
          <div>
            <span>有效计价项目</span>
            <strong>{summary.effectiveSelectedCount}</strong>
          </div>
          <div>
            <span>当前总价</span>
            <strong>{summary.totalAmount.toFixed(2)}</strong>
          </div>
        </div>
        {draft.unresolvedRoomNames.length ? (
          <p className="ren-warning">
            待确认房间映射：{draft.unresolvedRoomNames.join('、')}（已按规则要求标记，未静默归类）
          </p>
        ) : null}
      </article>

      {allModules.map((module) => (
        <ModuleSection
          key={module.key}
          title={module.title}
          items={grouped.get(module.key) ?? []}
          onChangeItem={handleUpdate}
        />
      ))}

      <article className="portal-card ren-footer-actions">
        <button type="button" className="budget-cta" onClick={() => navigate('/area-calculation')}>
          返回面积计算
        </button>
        <button
          type="button"
          className="budget-cta"
          disabled={summary.effectiveSelectedCount <= 0}
          onClick={handleGoBudget}
        >
          进入预算报价
        </button>
      </article>
      {summary.effectiveSelectedCount <= 0 ? (
        <p className="ren-block-reason">需至少一项已勾选且数量大于 0 的项目才可进入报价页。</p>
      ) : null}
    </section>
  )
}
