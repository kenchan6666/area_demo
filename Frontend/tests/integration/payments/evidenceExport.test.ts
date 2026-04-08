import { describe, expect, test } from 'vitest'

import { exportPaymentEvidencePack, getPaymentEvidenceTimeline } from '../../../src/features/payments/services/exportMockService'

describe('evidence export', () => {
  test('returns export reference and ready status', () => {
    const result = exportPaymentEvidencePack('proj-hk-001', 'csv')
    expect(result.status).toBe('ready')
    expect(result.exportRef).toContain('proj-hk-001')
  })

  test('returns timeline retention policy metadata', () => {
    const timeline = getPaymentEvidenceTimeline('proj-hk-001')
    expect(timeline.retentionPolicy.retentionYears).toBe(7)
  })
})
