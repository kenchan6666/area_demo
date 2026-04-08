import { beforeEach, describe, expect, test } from 'vitest'

import { appendAuditEvent, clearAuditEvents, listAuditEvents } from '../../../src/features/payments/services/auditTrail'

describe('audit timeline immutability', () => {
  beforeEach(() => {
    clearAuditEvents('proj-hk-001')
  })

  test('preserves append order', () => {
    appendAuditEvent('proj-hk-001', 'first', 'owner-001', { amount: 1 })
    appendAuditEvent('proj-hk-001', 'second', 'owner-001', { amount: 2 })

    const events = listAuditEvents('proj-hk-001')
    expect(events[0].type).toBe('first')
    expect(events[1].type).toBe('second')
  })
})
