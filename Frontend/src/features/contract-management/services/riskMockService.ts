import { CONTRACT_WORKSPACE_FIXTURE } from '../mock/contractWorkspace.fixture'
import type { ClauseFindingRecord, ProgressReminderRecord, QuoteFindingRecord } from '../types'

const quoteFindings: QuoteFindingRecord[] = [
  {
    varianceId: 'variance-1',
    itemName: '防水工程',
    varianceType: 'missing',
    riskLevel: 'red',
    referenceRangeMinHKD: 8000,
    referenceRangeMaxHKD: 15000,
  },
]

const progressReminders: ProgressReminderRecord[] = [
  {
    reminderId: 'reminder-1',
    triggerType: 'delay',
    thresholdDays: 3,
    severity: 'yellow',
    message: '工程進度已超過預設 3 日門檻，建議立即書面確認延誤原因。',
    createdAt: '2026-03-30T10:00:00+08:00',
  },
]

export async function scanContractRisks(contractId: string): Promise<{
  clauseFindings: ClauseFindingRecord[]
  quoteFindings: QuoteFindingRecord[]
  summary: { greenCount: number; yellowCount: number; redCount: number }
}> {
  const clauseFindings = CONTRACT_WORKSPACE_FIXTURE.clauseFindings.filter(() => Boolean(contractId))
  const allFindings = [...clauseFindings, ...quoteFindings]

  return {
    clauseFindings,
    quoteFindings,
    summary: {
      greenCount: allFindings.filter((item) => item.riskLevel === 'green').length,
      yellowCount: allFindings.filter((item) => item.riskLevel === 'yellow').length,
      redCount: allFindings.filter((item) => item.riskLevel === 'red').length,
    },
  }
}

export async function getProgressLegalReminders(caseId: string) {
  return {
    reminders: progressReminders.filter(() => Boolean(caseId)),
    appliedDelayThresholdDays: progressReminders[0]?.customThresholdDays ?? progressReminders[0]?.thresholdDays ?? 3,
  }
}