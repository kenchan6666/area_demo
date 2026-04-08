import { useCallback, useMemo, useState } from 'react'

import { acceptanceMockService } from '../services/acceptanceMockService'
import { closeoutMockService } from '../services/closeoutMockService'
import { defectMockService } from '../services/defectMockService'
import { retentionMockService } from '../services/retentionMockService'
import { listAcceptanceEvents } from './eventTimeline'
import type {
  AcceptanceDashboard,
  AcceptanceSignatureRecord,
  ChecklistItemRecord,
  CloseoutPackageRecord,
  DefectItemRecord,
  WarrantyRecord,
} from '../types/acceptanceCenter.types'

export function useAcceptanceCenterStore(projectId = 'proj-hk-001') {
  const [dashboard, setDashboard] = useState<AcceptanceDashboard | null>(null)
  const [checklistItems, setChecklistItems] = useState<ChecklistItemRecord[]>([])
  const [defects, setDefects] = useState<DefectItemRecord[]>([])
  const [signatures, setSignatures] = useState<AcceptanceSignatureRecord[]>([])
  const [closeoutPackage, setCloseoutPackage] = useState<CloseoutPackageRecord | null>(null)
  const [warrantyRecord, setWarrantyRecord] = useState<WarrantyRecord | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const next = await acceptanceMockService.getAcceptanceDashboard(projectId)
      setDashboard(next)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load acceptance dashboard')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  const loadInspectionWorkspace = useCallback(async (acceptanceCaseId: string) => {
    setLoading(true)
    setError(null)
    try {
      const next = await acceptanceMockService.getInspectionWorkspace(acceptanceCaseId)
      setChecklistItems(next.checklistItems)
      setDefects(next.defects)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load inspection workspace')
    } finally {
      setLoading(false)
    }
  }, [])

  const updateChecklist = useCallback(async (checklistItemId: string, outcome: ChecklistItemRecord['outcome']) => {
    const result = await acceptanceMockService.updateChecklistItemOutcome(checklistItemId, outcome)
    setChecklistItems((prev) => prev.map((item) => (item.checklistItemId === checklistItemId ? result.checklistItem : item)))
    await loadDashboard()
  }, [loadDashboard])

  const createDefect = useCallback(async (acceptanceCaseId: string, payload: Parameters<typeof defectMockService.createDefect>[1]) => {
    const result = await defectMockService.createDefect(acceptanceCaseId, payload)
    setDefects((prev) => [...prev, result.defect])
    await loadDashboard()
  }, [loadDashboard])

  const updateDefect = useCallback(async (defectId: string, status: DefectItemRecord['status'], contractorResponse?: string) => {
    const result = await defectMockService.updateDefectStatus(defectId, status, contractorResponse)
    setDefects((prev) => prev.map((item) => (item.defectId === defectId ? result.defect : item)))
    await loadDashboard()
  }, [loadDashboard])

  const decideAcceptance = useCallback(async (acceptanceCaseId: string, decision: 'accepted' | 'accepted_with_defects' | 'rejected') => {
    const result = await acceptanceMockService.recordAcceptanceDecision(acceptanceCaseId, decision)
    if (result.blockingIssues.length) {
      setError(result.blockingIssues.join(','))
      return
    }
    await loadDashboard()
  }, [loadDashboard])

  const signAcceptance = useCallback(async (
    acceptanceCaseId: string,
    signerRole: Parameters<typeof acceptanceMockService.addAcceptanceSignature>[1],
    signerId: string,
    decisionAlignment: Parameters<typeof acceptanceMockService.addAcceptanceSignature>[3],
  ) => {
    const next = await acceptanceMockService.addAcceptanceSignature(
      acceptanceCaseId,
      signerRole,
      signerId,
      decisionAlignment,
    )
    setSignatures(next)
    await loadDashboard()
  }, [loadDashboard])

  const evaluatePaymentRelease = useCallback(async (acceptanceCaseId: string) => {
    return retentionMockService.evaluatePaymentRelease(acceptanceCaseId)
  }, [])

  const requestOverride = useCallback(async (acceptanceCaseId: string, requestorId: string, reason: string) => {
    return retentionMockService.requestManualReleaseOverride(acceptanceCaseId, requestorId, reason)
  }, [])

  const approveOverride = useCallback(async (
    overrideRequestId: string,
    approverRole: 'owner' | 'admin_finance',
    approverId: string,
  ) => {
    return retentionMockService.approveManualReleaseOverride(overrideRequestId, approverRole, approverId)
  }, [])

  const generateCloseout = useCallback(async (acceptanceCaseId: string) => {
    const result = await closeoutMockService.generateCloseoutPackage(acceptanceCaseId)
    setCloseoutPackage(result.closeoutPackage)
    return result
  }, [])

  const exportCloseout = useCallback(async (closeoutPackageId: string, format: 'pdf' | 'project_archive') => {
    return closeoutMockService.exportCloseoutPackage(closeoutPackageId, format)
  }, [])

  const saveWarranty = useCallback(async (acceptanceCaseId: string, payload: Parameters<typeof closeoutMockService.saveWarrantyHandover>[1]) => {
    const next = await closeoutMockService.saveWarrantyHandover(acceptanceCaseId, payload)
    setWarrantyRecord(next)
  }, [])

  const getWarrantyReminders = useCallback(async () => {
    return closeoutMockService.getWarrantyReminders(projectId)
  }, [projectId])

  const acceptanceCaseId = dashboard?.acceptanceCase.acceptanceCaseId ?? 'accept-case-hk-001'

  const timeline = useMemo(() => listAcceptanceEvents(acceptanceCaseId), [acceptanceCaseId])

  return {
    dashboard,
    checklistItems,
    defects,
    signatures,
    closeoutPackage,
    warrantyRecord,
    error,
    loading,
    timeline,
    loadDashboard,
    loadInspectionWorkspace,
    updateChecklist,
    createDefect,
    updateDefect,
    decideAcceptance,
    signAcceptance,
    evaluatePaymentRelease,
    requestOverride,
    approveOverride,
    generateCloseout,
    exportCloseout,
    saveWarranty,
    getWarrantyReminders,
  }
}
