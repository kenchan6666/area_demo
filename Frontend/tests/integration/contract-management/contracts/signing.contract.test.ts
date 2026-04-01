import { describe, expect, it } from 'vitest'

import { contractMockService } from '../../../../src/features/contract-management/services/contractMockService'

describe('contract signing contract', () => {
  it('returns active only after both signatures complete', async () => {
    const workspace = await contractMockService.getContractWorkspace('case-hk-001')

    await contractMockService.acknowledgePaymentRisk(workspace.activeContract.contractId, 'Owner understands upfront payment risk.')
    await contractMockService.signContract(workspace.activeContract.contractId, 'owner')
    const result = await contractMockService.signContract(workspace.activeContract.contractId, 'contractor')

    expect(result.contractStatus).toBe('active')
    expect(result.effectiveAt).toBeTruthy()
  })
})