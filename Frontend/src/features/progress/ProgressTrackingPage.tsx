import { useState, useCallback, useRef } from 'react'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import type { CalendarMode } from './types/calendarMode'
import type { NodeDetailWithMeta } from './types/timelineNode'
import { useProgressTrackingState } from './hooks/useProgressTrackingState'
import { TimelineGeneratorForm } from './components/TimelineGeneratorForm'
import { GanttHeader } from './components/GanttHeader'
import { GanttRows } from './components/GanttRows'
import { NodeInlinePopup, type CellRect } from './components/NodeInlinePopup'
// ── Drawer 方案（已注釋，保留備用）──────────────────────────────────────────
// import { NodeDetailDrawer } from './components/NodeDetailDrawer'
// import { NodeDetailPanel } from './components/NodeDetailPanel'
// ────────────────────────────────────────────────────────────────────────────
import {
  getNodeDetail,
  updateNodeDetail,
  uploadPhoto,
  deletePhoto,
  withMeta,
} from './services/timelineNodeService'
import { resolveChartTitle } from './workItemI18n'
import './progressTracking.css'

export function ProgressTrackingPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const activeProjectId = runtimeState.activeProjectId
  const [startDate, setStartDate] = useState('2026-06-01')
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('fixed_45')
  const { timeline, errors, loading, generate, nodeCompletionMap, updateNodeCompletion } = useProgressTrackingState(activeProjectId)
  const [activeNode, setActiveNode] = useState<NodeDetailWithMeta | null>(null)
  const [activeNodeKey, setActiveNodeKey] = useState<string | null>(null)
  const [cellRect, setCellRect] = useState<CellRect | null>(null)
  // ── Drawer 方案狀態（已注釋，保留備用）────────────────────────────────────
  // const [drawerOpen, setDrawerOpen] = useState(false)
  // ────────────────────────────────────────────────────────────────────────
  const [nodeLoading, setNodeLoading] = useState(false)
  const [nodeError, setNodeError] = useState<string | null>(null)
  const [toggleLoading, setToggleLoading] = useState(false)
  const [uploadLoading, setUploadLoading] = useState(false)
  const loadingNodeRef = useRef<string | null>(null)

  const handleNodeClick = useCallback(
    async (itemCode: string, date: string, rect: DOMRect) => {
      const nodeKey = `${itemCode}-${date}`

      if (activeNodeKey === nodeKey) {
        setActiveNodeKey(null)
        setActiveNode(null)
        setNodeError(null)
        setCellRect(null)
        loadingNodeRef.current = null
        return
      }

      if (loadingNodeRef.current === nodeKey) return
      loadingNodeRef.current = nodeKey
      setNodeError(null)
      setNodeLoading(true)
      setActiveNodeKey(nodeKey)
      setActiveNode(null)
      setCellRect({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height })

      // ── Drawer 方案（已注釋）──────────────────────────────────────────────
      // setDrawerOpen(true)
      // ────────────────────────────────────────────────────────────────────

      const workItem = timeline?.workItems.find((w) => w.itemCode === itemCode)
      const itemNameZhHk = workItem?.nameZhHk ?? itemCode

      try {
        const detail = await getNodeDetail(activeProjectId, itemCode, date)
        if (loadingNodeRef.current === nodeKey) {
          setActiveNode(withMeta(detail, itemNameZhHk))
        }
      } catch {
        setNodeError(resolveMessage('progressErrLoadNode', locale, 'ui'))
      } finally {
        if (loadingNodeRef.current === nodeKey) {
          setNodeLoading(false)
          loadingNodeRef.current = null
        }
      }
    },
    [timeline, activeNodeKey],
  )

  const handleClosePopup = useCallback(() => {
    setActiveNodeKey(null)
    setActiveNode(null)
    setNodeError(null)
    setCellRect(null)
    // ── Drawer 方案（已注釋）──────────────────────────────────────────────
    // setDrawerOpen(false)
    // ────────────────────────────────────────────────────────────────────
  }, [])

  const handleUpdatePrompt = useCallback(
    async (prompt: string | null) => {
      if (!activeNode) return
      const updated = await updateNodeDetail(activeProjectId, activeNode.itemCode, activeNode.date, {
        customPrompt: prompt,
      })
      setActiveNode(withMeta(updated, activeNode.itemNameZhHk))
    },
    [activeNode, activeProjectId],
  )

  const handleToggleComplete = useCallback(async () => {
    if (!activeNode) return
    setToggleLoading(true)
    const prevCompleted = activeNode.isCompleted
    const nodeKey = `${activeNode.itemCode}-${activeNode.date}`

    updateNodeCompletion(nodeKey, !prevCompleted)
    setActiveNode((prev) => (prev ? { ...prev, isCompleted: !prevCompleted } : prev))

    try {
      const updated = await updateNodeDetail(activeProjectId, activeNode.itemCode, activeNode.date, {
        isCompleted: !prevCompleted,
      })
      setActiveNode(withMeta(updated, activeNode.itemNameZhHk))
      updateNodeCompletion(nodeKey, updated.isCompleted)
    } catch {
      updateNodeCompletion(nodeKey, prevCompleted)
      setActiveNode((prev) => (prev ? { ...prev, isCompleted: prevCompleted } : prev))
      setNodeError(resolveMessage('progressErrUpdateStatus', locale, 'ui'))
    } finally {
      setToggleLoading(false)
    }
  }, [activeNode, activeProjectId, updateNodeCompletion])

  const handleUploadPhoto = useCallback(
    async (file: File) => {
      if (!activeNode) return
      setUploadLoading(true)
      try {
        const result = await uploadPhoto(activeProjectId, activeNode.itemCode, activeNode.date, file)
        setActiveNode((prev) =>
          prev
            ? {
                ...prev,
                completionPhotos: [
                  ...prev.completionPhotos,
                  { photoId: result.photoId, url: result.url, uploadedAt: result.uploadedAt },
                ],
              }
            : prev,
        )
      } catch {
        setNodeError(resolveMessage('progressErrUploadPhoto', locale, 'ui'))
      } finally {
        setUploadLoading(false)
      }
    },
    [activeNode, activeProjectId],
  )

  const handleDeletePhoto = useCallback(
    async (photoId: string) => {
      if (!activeNode) return
      try {
        await deletePhoto(activeProjectId, activeNode.itemCode, activeNode.date, photoId)
        setActiveNode((prev) =>
          prev
            ? { ...prev, completionPhotos: prev.completionPhotos.filter((p) => p.photoId !== photoId) }
            : prev,
        )
      } catch {
        setNodeError(resolveMessage('progressErrDeletePhoto', locale, 'ui'))
      }
    },
    [activeNode, activeProjectId],
  )

  return (
    <div className="progress-tracking-page">
      <TimelineGeneratorForm
        startDate={startDate}
        calendarMode={calendarMode}
        onStartDateChange={setStartDate}
        onCalendarModeChange={setCalendarMode}
        onGenerate={() => generate({ startDate, calendarMode })}
      />

      {errors.length ? (
        <section className="portal-card progress-error-box" role="alert">
          <h3>{resolveMessage('progressValidationErrorsTitle', locale, 'ui')}</h3>
          <ul>
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {timeline ? (
        <section className="portal-card gantt-scroll-wrap" aria-label="gantt-grid">
          <h3>{resolveChartTitle(locale)}</h3>
          <p>
            {loading
              ? resolveMessage('progressLoadingState', locale, 'ui')
              : resolveMessage('progressGeneratedState', locale, 'ui')}
          </p>
          <div className="gantt-grid-container">
            <GanttHeader totalDays={timeline.totalCalendarDays} />
            <GanttRows
              workItems={timeline.workItems}
              dailyGrid={timeline.dailyGrid}
              nodeCompletionMap={nodeCompletionMap}
              onNodeClick={handleNodeClick}
            />
          </div>

          {cellRect && activeNodeKey && (
            <NodeInlinePopup
              node={activeNode}
              cellRect={cellRect}
              loading={nodeLoading}
              error={nodeError}
              toggleLoading={toggleLoading}
              uploadLoading={uploadLoading}
              onClose={handleClosePopup}
              onUpdatePrompt={handleUpdatePrompt}
              onToggleComplete={handleToggleComplete}
              onUploadPhoto={handleUploadPhoto}
              onDeletePhoto={handleDeletePhoto}
            />
          )}
          {/* ── Drawer 方案（已注釋，保留備用）──────────────────────────────
          <NodeDetailDrawer isOpen={drawerOpen} onClose={handleClosePopup} title={activeNode?.itemNameZhHk}>
            ...
          </NodeDetailDrawer>
          ────────────────────────────────────────────────────────────────── */}
        </section>
      ) : null}
    </div>
  )
}
