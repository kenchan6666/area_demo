import { useCallback, useEffect, useMemo, useState } from 'react'

import type { AlertEvent, CheckInRecord, DelayEvent, PaymentSummary, TimelineGenerationResponse } from '../types/timeline'
import type { NodeCompletionMap } from '../types/timelineNode'
import { useUiStore } from '../../../app/store'
import { DEFAULT_TIMELINE_REQUEST } from '../services/mockFixtures'
import { generateMockTimeline, getAcceptancePaymentSummary, getMockAlerts, listCheckIns, submitCheckIn } from '../services/mockProgressService'
import { submitDelayEvent } from '../services/delayWorkflow'
import { validateCheckIn } from '../services/checkInValidator'

function timelineKey(projectId: string) { return `progress-timeline-${projectId}` }
function completionKey(projectId: string) { return `progress-completion-${projectId}` }

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch { return null }
}

function writeJson(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* quota */ }
}

export function useProgressTrackingState(projectId?: string) {
  const { projectResetCounters } = useUiStore()
  const resetCounter = projectId ? (projectResetCounters[projectId] ?? 0) : 0

  const [timeline, setTimeline] = useState<TimelineGenerationResponse | null>(() =>
    projectId ? readJson<TimelineGenerationResponse>(timelineKey(projectId)) : null,
  )
  const [nodeCompletionMap, setNodeCompletionMap] = useState<NodeCompletionMap>(() =>
    projectId ? (readJson<NodeCompletionMap>(completionKey(projectId)) ?? {}) : {},
  )
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [alerts, setAlerts] = useState<AlertEvent[]>([])
  const [delayEvents, setDelayEvents] = useState<DelayEvent[]>([])
  const [paymentSummary, setPaymentSummary] = useState<PaymentSummary | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  // Reload from localStorage when projectId changes OR when a new analysis resets the project.
  // resetCounter is bumped by AreaCalculationPage after a successful submit so that
  // in-memory state is cleared even if the progress page is currently mounted.
  useEffect(() => {
    if (!projectId) {
      setTimeline(null)
      setNodeCompletionMap({})
      return
    }
    setTimeline(readJson<TimelineGenerationResponse>(timelineKey(projectId)))
    setNodeCompletionMap(readJson<NodeCompletionMap>(completionKey(projectId)) ?? {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, resetCounter])

  // Persist completionMap changes
  useEffect(() => {
    if (!projectId) return
    writeJson(completionKey(projectId), nodeCompletionMap)
  }, [nodeCompletionMap, projectId])

  const generate = useCallback(async (input?: { startDate?: string; calendarMode?: 'fixed_45' | 'holiday_extend' }) => {
    setLoading(true)
    const generated = await generateMockTimeline({
      ...DEFAULT_TIMELINE_REQUEST,
      startDate: input?.startDate ?? DEFAULT_TIMELINE_REQUEST.startDate,
      calendarMode: input?.calendarMode ?? DEFAULT_TIMELINE_REQUEST.calendarMode,
    })
    const payments = await getAcceptancePaymentSummary()
    const existingCheckIns = await listCheckIns(DEFAULT_TIMELINE_REQUEST.projectId)
    const today = new Date().toISOString().slice(0, 10)
    const activeAlerts = await getMockAlerts(generated, today)

    setTimeline(generated)
    setPaymentSummary(payments)
    setCheckIns(existingCheckIns)
    setAlerts(activeAlerts)
    setLoading(false)

    if (projectId) {
      writeJson(timelineKey(projectId), generated)
    }
  }, [projectId])

  /** Call when user toggles a node's completion; persists automatically */
  const updateNodeCompletion = useCallback((nodeKey: string, isCompleted: boolean) => {
    setNodeCompletionMap((prev) => ({ ...prev, [nodeKey]: isCompleted }))
  }, [])

  const submitDailyCheckIn = useCallback(async (record: Omit<CheckInRecord, 'checkInId'>) => {
    const result = validateCheckIn(record)
    if (!result.valid) {
      setErrors(result.errors)
      return false
    }
    setErrors([])
    await submitCheckIn({ ...record, checkInId: '' })
    const next = await listCheckIns(record.projectId)
    setCheckIns(next)
    return true
  }, [])

  const reportDelay = useCallback((itemCode: string, reason: string) => {
    const event = submitDelayEvent('proj-hk-001', itemCode, reason, new Date().toISOString())
    setDelayEvents((previous) => [event, ...previous])
  }, [])

  const timelinePayload = useMemo(() => {
    if (!timeline) return null
    return {
      chartTitle: timeline.chartTitle,
      totalCalendarDays: timeline.totalCalendarDays,
      workItems: timeline.workItems,
      dailyGrid: timeline.dailyGrid,
    }
  }, [timeline])

  return {
    timeline,
    nodeCompletionMap,
    updateNodeCompletion,
    checkIns,
    alerts,
    delayEvents,
    paymentSummary,
    errors,
    loading,
    timelinePayload,
    generate,
    submitDailyCheckIn,
    reportDelay,
  }
}
