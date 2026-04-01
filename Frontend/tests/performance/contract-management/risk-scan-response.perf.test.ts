import { describe, expect, it } from 'vitest'

import { scanContractRisks } from '../../../src/features/contract-management/services/riskMockService'

describe('risk scan response performance', () => {
  it('scanContractRisks completes within 500ms', async () => {
    const start = performance.now()
    await scanContractRisks('contract-hk-001')
    const elapsed = performance.now() - start
    expect(elapsed).toBeLessThan(500)
  })
})
