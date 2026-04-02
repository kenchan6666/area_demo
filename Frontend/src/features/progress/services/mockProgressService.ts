import type {
  AlertEvent,
  CheckInRecord,
  PaymentSummary,
  TimelineGenerationRequest,
  TimelineGenerationResponse,
} from '../types/timeline'
import { generateTimeline } from './mockTimelineGenerator'
import { evaluateAlerts } from './alertEvaluator'

const checkIns: CheckInRecord[] = []

const paymentSummary: PaymentSummary = {
  depositPercent: 20,
  milestones: [
    {
      milestoneId: 'ms-tiling',
      projectId: 'proj-hk-001',
      title: '泥水工程驗收',
      linkedItemCodes: ['masonry'],
      plannedDate: '2026-06-18',
      acceptanceStatus: 'pending',
      paymentStatus: 'unpaid',
      amountPercent: 25,
    },
    {
      milestoneId: 'ms-handover',
      projectId: 'proj-hk-001',
      title: '最終交付驗收',
      linkedItemCodes: ['handover'],
      plannedDate: '2026-07-15',
      acceptanceStatus: 'pending',
      paymentStatus: 'unpaid',
      amountPercent: 55,
    },
  ],
}

export async function generateMockTimeline(
  request: TimelineGenerationRequest,
): Promise<TimelineGenerationResponse> {
  return Promise.resolve(generateTimeline(request))
}

export async function submitCheckIn(record: CheckInRecord): Promise<CheckInRecord> {
  const saved = {
    ...record,
    checkInId: record.checkInId || `chk-${checkIns.length + 1}`,
  }
  checkIns.unshift(saved)
  return Promise.resolve(saved)
}

export async function listCheckIns(projectId: string): Promise<CheckInRecord[]> {
  return Promise.resolve(checkIns.filter((item) => item.projectId === projectId))
}

export async function getAcceptancePaymentSummary(): Promise<PaymentSummary> {
  return Promise.resolve(paymentSummary)
}

export async function getMockAlerts(
  timeline: TimelineGenerationResponse,
  nowIsoDate: string,
): Promise<AlertEvent[]> {
  const alerts = evaluateAlerts({
    projectId: 'proj-hk-001',
    timeline,
    checkIns,
    nowIsoDate,
  })
  return Promise.resolve(alerts)
}
