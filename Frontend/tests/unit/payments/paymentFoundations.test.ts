import { beforeEach, describe, expect, test } from 'vitest'

import { appendAuditEvent, clearAuditEvents, listAuditEvents } from '../../../src/features/payments/services/auditTrail'
import { executePaymentAttempt, clearGatewayReplayCache } from '../../../src/features/payments/services/gatewayMockService'

describe('payment foundations', () => {
  beforeEach(() => {
    clearAuditEvents('proj-hk-001')
    clearGatewayReplayCache()
  })

  test('audit log is append-only', () => {
    appendAuditEvent('proj-hk-001', 'event-one', 'owner-001', {})
    appendAuditEvent('proj-hk-001', 'event-two', 'owner-001', {})

    const events = listAuditEvents('proj-hk-001')
    expect(events).toHaveLength(2)
    expect(events[0].type).toBe('event-one')
    expect(events[1].type).toBe('event-two')
  })

  test('idempotency replays within replay window', () => {
    const first = executePaymentAttempt('ms-001', {
      method: 'card',
      amount: 100,
      idempotencyKey: 'idem-1',
    })

    const replay = executePaymentAttempt('ms-001', {
      method: 'card',
      amount: 100,
      idempotencyKey: 'idem-1',
    })

    expect(replay.paymentAttempt.id).toBe(first.paymentAttempt.id)
  })
})
