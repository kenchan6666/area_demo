import type { CalendarMode } from './calendarMode'

export type WorkItemStatus = 'not_started' | 'in_progress' | 'completed' | 'delayed'
export type WorkItemApplicability = 'applicable' | 'not_applicable'
export type DailyMarker = 'filled' | 'blank'
export type AlertType = 'overdue_3_days' | 'no_checkin_3_days'

export interface WorkItemTemplate {
  itemCode: string
  sequence: number
  nameZhHk: string
  defaultDurationDays: number
  dependencies: string[]
  conflictGroup: string
  optional?: boolean
}

export interface WorkItemTimeline {
  itemCode: string
  sequence: number
  nameZhHk: string
  defaultDurationDays: number
  effectiveDurationDays: number
  startDate?: string
  endDate?: string
  applicability: WorkItemApplicability
  status: WorkItemStatus
  dependencies: string[]
  conflictGroup: string
}

export interface DailyProgressCell {
  itemCode: string
  dayIndex: number
  date: string
  marker: DailyMarker
  isHoliday: boolean
  isWorkingDay: boolean
  note?: string
}

export interface TimelineGenerationRequest {
  projectId: string
  startDate: string
  sizeRange: '500_800_sqft'
  calendarMode: CalendarMode
  holidays: string[]
  optionalItems: string[]
}

export interface TimelineGenerationResponse {
  chartTitle: string
  totalCalendarDays: number
  workItems: WorkItemTimeline[]
  dailyGrid: DailyProgressCell[]
}

export interface CheckInRecord {
  checkInId: string
  projectId: string
  itemCode: string
  progressPercent: number
  mediaList: Array<{ type: 'photo' | 'video'; url: string }>
  updatedAt: string
  comment?: string
}

export interface AcceptanceMilestone {
  milestoneId: string
  projectId: string
  title: string
  linkedItemCodes: string[]
  plannedDate: string
  acceptedDate?: string
  acceptanceStatus: 'pending' | 'accepted' | 'rejected'
  paymentStatus: 'unpaid' | 'approved' | 'paid'
  amountPercent: number
}

export interface PaymentSummary {
  depositPercent: number
  milestones: AcceptanceMilestone[]
}

export interface AlertEvent {
  alertId: string
  projectId: string
  itemCode: string
  alertType: AlertType
  triggeredAt: string
  recipients: string[]
  resolved: boolean
}

export interface DelayEvent {
  delayEventId: string
  projectId: string
  itemCode: string
  reason: string
  reportedAt: string
  approvalStatus: 'pending' | 'approved' | 'rejected'
  penaltyApplicable: boolean
}
