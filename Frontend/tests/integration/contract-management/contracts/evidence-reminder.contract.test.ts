import { describe, expect, it } from 'vitest'

import { getProgressLegalReminders } from '../../../../src/features/contract-management/services/riskMockService'
import { generateEvidenceBundle } from '../../../../src/features/contract-management/services/evidenceMockService'
import type { ProgressReminderRecord, EvidenceBundleRecord } from '../../../../src/features/contract-management/types'

describe('evidence and reminder interface contracts', () => {
  it('ProgressReminderRecord matches expected shape', async () => {
    const result = await getProgressLegalReminders('case-hk-001')
    const reminder: ProgressReminderRecord | undefined = result.reminders[0]
    if (reminder) {
      expect(typeof reminder.reminderId).toBe('string')
      expect(['delay', 'payment_ratio', 'quality', 'abandonment', 'structure']).toContain(reminder.triggerType)
      expect(typeof reminder.thresholdDays).toBe('number')
      expect(['yellow', 'red']).toContain(reminder.severity)
      expect(typeof reminder.message).toBe('string')
    }
  })

  it('EvidenceBundleRecord matches expected shape', async () => {
    const bundle: EvidenceBundleRecord = await generateEvidenceBundle('case-hk-001')
    expect(typeof bundle.bundleId).toBe('string')
    expect(typeof bundle.generatedAt).toBe('string')
    expect(bundle.exportStatus).toBe('ready')
    expect(typeof bundle.summary.caseTitle).toBe('string')
    expect(typeof bundle.summary.disputeStage).toBe('string')
    expect(typeof bundle.summary.evidenceCountByType).toBe('object')
    expect(Array.isArray(bundle.summary.timelineEntries)).toBe(true)
  })
})
