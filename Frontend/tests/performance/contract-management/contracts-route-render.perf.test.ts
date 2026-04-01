import { describe, expect, it } from 'vitest'

import { contractMockService } from '../../../src/features/contract-management/services/contractMockService'
import { scanContractRisks } from '../../../src/features/contract-management/services/riskMockService'
import { getProgressLegalReminders } from '../../../src/features/contract-management/services/riskMockService'

describe('/contracts route data loading performance', () => {
  it('full workspace data loading completes within 2500ms', async () => {
    const start = performance.now()
    const workspace = await contractMockService.getContractWorkspace('case-hk-001')
    await scanContractRisks(workspace.activeContract.contractId)
    await getProgressLegalReminders(workspace.case.caseId)
    const elapsed = performance.now() - start
    expect(elapsed).toBeLessThan(2500)
  })
})

