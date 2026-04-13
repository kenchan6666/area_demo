import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import type { AnalyzeResponse, SelectionToBudgetPayload } from '../../types/domain'
import { ModuleSection } from './components/ModuleSection'
import { ACTIVE_ANALYSIS_KEY, FIXED_MODULES } from './constants'
import { QUOTE_CATALOG } from './data/quoteCatalog'
import { computeInitialQuantity, summarizeSelection } from './pricingEngine'
import { toSelectionToBudgetPayload } from './payloadMapper'
import { resolveRoomModuleKey } from './roomAliasMap'
import { loadSelectionDraft, saveSelectionDraft, saveSelectionToBudgetPayload } from './storage'
import type { SupportedLocale } from '../../types/domain'
import type { ModuleKey, RenovationModuleDefinition, RenovationSelectionItem, SelectionDraft } from './types'
import './renovationSelection.css'

function getAnalysisFromRouteOrStorage(maybe: AnalyzeResponse | null, projectId?: string): AnalyzeResponse | null {
  if (maybe) return maybe
  const key = projectId ? `${ACTIVE_ANALYSIS_KEY}-${projectId}` : ACTIVE_ANALYSIS_KEY
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AnalyzeResponse
  } catch {
    return null
  }
}

function roomTitle(moduleKey: ModuleKey, locale: SupportedLocale): string {
  switch (moduleKey) {
    case 'living_dining':
      return resolveMessage('renSelRoomLivingDining', locale, 'ui')
    case 'master_bed':
      return resolveMessage('renSelRoomMasterBed', locale, 'ui')
    case 'secondary_bed':
      return resolveMessage('renSelRoomSecondaryBed', locale, 'ui')
    case 'kitchen':
      return resolveMessage('renSelRoomKitchen', locale, 'ui')
    case 'bathroom':
      return resolveMessage('renSelRoomBathroom', locale, 'ui')
    case 'balcony':
      return resolveMessage('renSelRoomBalcony', locale, 'ui')
    case 'pending_confirmation':
      return resolveMessage('renSelRoomPending', locale, 'ui')
    default:
      return moduleKey
  }
}

function buildDraftFromAnalysis(analysis: AnalyzeResponse, locale: SupportedLocale): SelectionDraft {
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
        title: roomTitle(result.moduleKey, locale),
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
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const activeProjectId = runtimeState.activeProjectId
  const routeState = location.state as { analysis?: AnalyzeResponse } | null
  const analysis = useMemo(
    () => getAnalysisFromRouteOrStorage(routeState?.analysis ?? null, activeProjectId),
    [routeState?.analysis, activeProjectId],
  )
  const [draft, setDraft] = useState<SelectionDraft | null>(() => {
    if (!analysis) return null
    const cached = loadSelectionDraft()
    if (cached?.analysis.analysis_id === analysis.analysis_id) {
      return cached
    }
    return buildDraftFromAnalysis(analysis, locale)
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
        <h2>{resolveMessage('renSelPageTitle', locale, 'ui')}</h2>
        <p>{resolveMessage('renSelNoAnalysis', locale, 'ui')}</p>
        <button type="button" className="budget-cta" onClick={() => navigate('/area-calculation')}>
          {resolveMessage('renSelBackToArea', locale, 'ui')}
        </button>
      </section>
    )
  }

  const allModules: Array<{ key: ModuleKey; title: string }> = [
    { key: 'direct_cost', title: resolveMessage('renSelModuleDirectCost', locale, 'ui') },
    { key: 'water', title: resolveMessage('renSelModuleWater', locale, 'ui') },
    { key: 'electric', title: resolveMessage('renSelModuleElectric', locale, 'ui') },
    ...(['living_dining', 'master_bed', 'secondary_bed', 'kitchen', 'bathroom', 'balcony'] as ModuleKey[])
      .filter((key) => (grouped.get(key) ?? []).length > 0)
      .map((key) => ({ key, title: roomTitle(key, locale) })),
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
    saveSelectionToBudgetPayload(payload, activeProjectId)
    navigate('/budget', { state: { selectionPayload: payload } })
  }

  return (
    <section className="renovation-selection-page">
      <article className="portal-card">
        <div className="ren-summary-bar">
          <p>{resolveMessage('renSelSummaryHint', locale, 'ui')}</p>
          <div className="ren-summary-stats">
            <div className="ren-stat">
              <span>{resolveMessage('renSelChecked', locale, 'ui')}</span>
              <strong>{summary.selectedCount}</strong>
            </div>
            <div className="ren-stat">
              <span>{resolveMessage('renSelPricedItems', locale, 'ui')}</span>
              <strong>{summary.effectiveSelectedCount}</strong>
            </div>
            <div className="ren-stat">
              <span>{resolveMessage('renSelTotal', locale, 'ui')}</span>
              <strong>{summary.totalAmount.toFixed(0)}</strong>
            </div>
          </div>
        </div>
        {draft.unresolvedRoomNames.length ? (
          <p className="ren-warning" style={{ marginTop: 8 }}>
            {resolveMessage('renSelPendingRooms', locale, 'ui')}{draft.unresolvedRoomNames.join('、')}
          </p>
        ) : null}
      </article>

      {allModules.map((module) => (
        <ModuleSection
          key={module.key}
          title={module.title}
          items={grouped.get(module.key) ?? []}
          locale={locale}
          onChangeItem={handleUpdate}
        />
      ))}

      <article className="portal-card ren-footer-actions">
        <button type="button" className="budget-cta" onClick={() => navigate('/area-calculation')}>
          {resolveMessage('renSelBackToArea', locale, 'ui')}
        </button>
        <button
          type="button"
          className="budget-cta"
          disabled={summary.effectiveSelectedCount <= 0}
          onClick={handleGoBudget}
        >
          {resolveMessage('renSelGoToBudget', locale, 'ui')}
        </button>
      </article>
      {summary.effectiveSelectedCount <= 0 ? (
        <p className="ren-block-reason">{resolveMessage('renSelBlockReason', locale, 'ui')}</p>
      ) : null}
    </section>
  )
}
