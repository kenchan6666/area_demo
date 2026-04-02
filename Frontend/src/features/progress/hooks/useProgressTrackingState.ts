import { useCallback, useMemo, useState } from 'react'

import type { AlertEvent, CheckInRecord, DelayEvent, PaymentSummary, TimelineGenerationResponse } from '../types/timeline'
import { DEFAULT_TIMELINE_REQUEST } from '../services/mockFixtures'
import { generateMockTimeline, getAcceptancePaymentSummary, getMockAlerts, listCheckIns, submitCheckIn } from '../services/mockProgressService'
import { submitDelayEvent } from '../services/delayWorkflow'
import { validateCheckIn } from '../services/checkInValidator'

export function useProgressTrackingState() {
  const [timeline, setTimeline] = useState<TimelineGenerationResponse | null>(null)
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [alerts, setAlerts] = useState<AlertEvent[]>([])
  const [delayEvents, setDelayEvents] = useState<DelayEvent[]>([])
  const [paymentSummary, setPaymentSummary] = useState<PaymentSummary | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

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
    if (!timeline) {
      return null
    }
    return {
      chartTitle: timeline.chartTitle,
      totalCalendarDays: timeline.totalCalendarDays,
      workItems: timeline.workItems,
      dailyGrid: timeline.dailyGrid,
    }
  }, [timeline])

  return {
    timeline,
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
