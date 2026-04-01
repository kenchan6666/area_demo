import { describe, expect, it } from 'vitest'

import { scanContractRisks } from '../../../../src/features/contract-management/services/riskMockService'
import type { ClauseFindingRecord, QuoteFindingRecord } from '../../../../src/features/contract-management/types'

describe('scanContractRisks contract schema', () => {
  it('response matches ClauseFindingRecord shape', async () => {
    const result = await scanContractRisks('contract-hk-001')
    const finding: ClauseFindingRecord | undefined = result.clauseFindings[0]
    if (finding) {
      expect(typeof finding.findingId).toBe('string')
      expect(typeof finding.clauseKey).toBe('string')
      expect(['green', 'yellow', 'red']).toContain(finding.riskLevel)
      expect(typeof finding.explanation).toBe('string')
      expect(typeof finding.suggestion).toBe('string')
    }
  })

  it('response matches QuoteFindingRecord shape', async () => {
    const result = await scanContractRisks('contract-hk-001')
    const finding: QuoteFindingRecord | undefined = result.quoteFindings[0]
    if (finding) {
      expect(typeof finding.varianceId).toBe('string')
      expect(typeof finding.itemName).toBe('string')
      expect(['high', 'low', 'missing']).toContain(finding.varianceType)
      expect(['green', 'yellow', 'red']).toContain(finding.riskLevel)
    }
  })
})
