import { useCallback, useMemo, useState } from 'react'

import { CONTRACT_MANAGEMENT_DEFAULT_CASE_ID } from '../constants'
import { contractMockService } from '../services/contractMockService'
import { getProgressLegalReminders, scanContractRisks } from '../services/riskMockService'
import { listAuditEvents } from '../services/auditTrail'
import type { AuditEventRecord } from '../services/auditTrail'
import type { ContractWorkspace } from '../types'

export function useContractManagementStore(caseId = CONTRACT_MANAGEMENT_DEFAULT_CASE_ID) {
  const [workspace, setWorkspace] = useState<ContractWorkspace | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([])
  const [delayThresholdDays, setDelayThresholdDays] = useState(3)

  const loadWorkspace = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const nextWorkspace = await contractMockService.getContractWorkspace(caseId)
      const riskResult = await scanContractRisks(nextWorkspace.activeContract.contractId)
      const reminderResult = await getProgressLegalReminders(nextWorkspace.case.caseId)
      setWorkspace({
        ...nextWorkspace,
        clauseFindings: riskResult.clauseFindings,
        quoteFindings: riskResult.quoteFindings,
        reminders: reminderResult.reminders,
      })
      setAuditEvents(listAuditEvents(nextWorkspace.case.caseId))
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load contract workspace')
    } finally {
      setLoading(false)
    }
  }, [caseId])

  return useMemo(
    () => ({
      workspace,
      loading,
      error,
      loadWorkspace,
      setWorkspace,
      auditEvents,
      delayThresholdDays,
      setDelayThresholdDays,
    }),
    [workspace, loading, error, loadWorkspace, auditEvents, delayThresholdDays],
  )
}