import { useState } from 'react'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import type { CalendarMode } from './types/calendarMode'
import { useProgressTrackingState } from './hooks/useProgressTrackingState'
import { TimelineGeneratorForm } from './components/TimelineGeneratorForm'
import { GanttHeader } from './components/GanttHeader'
import { GanttRows } from './components/GanttRows'
import { TimelinePayloadPanel } from './components/TimelinePayloadPanel'
import { CheckInForm } from './components/CheckInForm'
import { CheckInHistoryPanel } from './components/CheckInHistoryPanel'
import { AcceptanceMilestonePanel } from './components/AcceptanceMilestonePanel'
import { PaymentPlanPanel } from './components/PaymentPlanPanel'
import { AlertPanel } from './components/AlertPanel'
import { DelayReportForm } from './components/DelayReportForm'
import { ConstructionLogInstructions } from './components/ConstructionLogInstructions'
import './progressTracking.css'

export function ProgressTrackingPage() {
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [startDate, setStartDate] = useState('2026-06-01')
  const [calendarMode, setCalendarMode] = useState<CalendarMode>('fixed_45')
  const {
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
  } = useProgressTrackingState()

  const handleCheckInSubmit = async (data: {
    itemCode: string
    progressPercent: number
    mediaUrl: string
    updatedAt: string
    comment: string
  }) => {
    await submitDailyCheckIn({
      projectId: 'proj-hk-001',
      itemCode: data.itemCode,
      progressPercent: data.progressPercent,
      mediaList: [{ type: 'photo', url: data.mediaUrl }],
      updatedAt: data.updatedAt,
      comment: data.comment,
    })
  }

  return (
    <div className="progress-tracking-page">
      <section className="portal-card progress-page-head">
        <h2>{resolveMessage('progressPageTitle', locale, 'ui')}</h2>
        <p>{resolveMessage('progressPageIntro', locale, 'ui')}</p>
      </section>

      <TimelineGeneratorForm
        startDate={startDate}
        calendarMode={calendarMode}
        onStartDateChange={setStartDate}
        onCalendarModeChange={setCalendarMode}
        onGenerate={() =>
          generate({
            startDate,
            calendarMode,
          })
        }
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
          <h3>{timeline.chartTitle}</h3>
          <p>{loading ? resolveMessage('progressLoadingState', locale, 'ui') : resolveMessage('progressGeneratedState', locale, 'ui')}</p>
          <div className="gantt-grid-container">
            <GanttHeader totalDays={timeline.totalCalendarDays} />
            <GanttRows workItems={timeline.workItems} dailyGrid={timeline.dailyGrid} />
          </div>
        </section>
      ) : null}

      {timelinePayload ? <TimelinePayloadPanel payload={timelinePayload} /> : null}

      <CheckInForm onSubmit={handleCheckInSubmit} />
      <CheckInHistoryPanel checkIns={checkIns} />

      {paymentSummary ? (
        <>
          <AcceptanceMilestonePanel milestones={paymentSummary.milestones} />
          <PaymentPlanPanel paymentSummary={paymentSummary} />
        </>
      ) : null}

      <AlertPanel alerts={alerts} />
      <DelayReportForm onReport={reportDelay} />

      <section className="portal-card">
        <h3>{resolveMessage('progressDelayStatusTitle', locale, 'ui')}</h3>
        <ul className="simple-list">
          {delayEvents.map((event) => (
            <li key={event.delayEventId}>
              {event.itemCode} · {event.reason} · {event.approvalStatus}
            </li>
          ))}
          {!delayEvents.length ? <li>{resolveMessage('progressNoDelayReports', locale, 'ui')}</li> : null}
        </ul>
      </section>

      <ConstructionLogInstructions />
    </div>
  )
}
