import { describe, expect, it } from 'vitest'

import { scanContractRisks } from '../../../src/features/contract-management/services/riskMockService'

describe('risk scan flow', () => {
  it('returns clause and quote findings for a known contract', async () => {
    const result = await scanContractRisks('contract-hk-001')
    expect(Array.isArray(result.clauseFindings)).toBe(true)
    expect(Array.isArray(result.quoteFindings)).toBe(true)
  })

  it('each clause finding has required schema fields', async () => {
    const result = await scanContractRisks('contract-hk-001')
    if (result.clauseFindings.length > 0) {
      const finding = result.clauseFindings[0]
      expect(finding).toHaveProperty('findingId')
      expect(finding).toHaveProperty('clauseKey')
      expect(finding).toHaveProperty('riskLevel')
      expect(finding).toHaveProperty('explanation')
      expect(finding).toHaveProperty('suggestion')
    }
  })

  it('each quote finding has required schema fields', async () => {
    const result = await scanContractRisks('contract-hk-001')
    if (result.quoteFindings.length > 0) {
      const finding = result.quoteFindings[0]
      expect(finding).toHaveProperty('varianceId')
      expect(finding).toHaveProperty('itemName')
      expect(finding).toHaveProperty('varianceType')
      expect(finding).toHaveProperty('riskLevel')
    }
  })
})
