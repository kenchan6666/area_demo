import { describe, expect, it } from 'vitest'

import { listEvidence, uploadEvidence, deleteEvidence, generateEvidenceBundle } from '../../../src/features/contract-management/services/evidenceMockService'

describe('reminder and evidence flow', () => {
  it('lists evidence for case-related roles', async () => {
    const items = await listEvidence('case-hk-001', true)
    expect(Array.isArray(items)).toBe(true)
  })

  it('returns empty list for non-case-related roles', async () => {
    const items = await listEvidence('case-hk-001', false)
    expect(items).toHaveLength(0)
  })

  it('can upload new evidence and persist it', async () => {
    const beforeItems = await listEvidence('case-hk-001', true)
    await uploadEvidence('case-hk-001', {
      type: 'photo',
      uploaderId: 'owner-hk-001',
      visibleToCaseRoles: true,
      canEdit: true,
      canDelete: true,
      retentionUntil: '2033-03-31',
    })
    const afterItems = await listEvidence('case-hk-001', true)
    expect(afterItems.length).toBeGreaterThan(beforeItems.length)
  })

  it('owner can delete uploaded evidence', async () => {
    const uploaded = await uploadEvidence('case-hk-001', {
      type: 'receipt',
      uploaderId: 'owner-hk-001',
      visibleToCaseRoles: true,
      canEdit: true,
      canDelete: true,
      retentionUntil: '2033-03-31',
    })
    const result = await deleteEvidence(uploaded.evidenceId, 'owner-hk-001', 'owner-hk-001')
    expect(result.success).toBe(true)
  })

  it('unrelated actor cannot delete evidence', async () => {
    const uploaded = await uploadEvidence('case-hk-001', {
      type: 'contract',
      uploaderId: 'owner-hk-001',
      visibleToCaseRoles: true,
      canEdit: true,
      canDelete: true,
      retentionUntil: '2033-03-31',
    })
    const result = await deleteEvidence(uploaded.evidenceId, 'random-user', 'owner-hk-001')
    expect(result.success).toBe(false)
    expect(result.errorCode).toBe('forbidden')
  })

  it('generates evidence bundle with summary', async () => {
    const bundle = await generateEvidenceBundle('case-hk-001')
    expect(bundle).toHaveProperty('bundleId')
    expect(bundle.exportStatus).toBe('ready')
    expect(bundle.summary.evidenceCountByType).toBeTruthy()
  })
})
