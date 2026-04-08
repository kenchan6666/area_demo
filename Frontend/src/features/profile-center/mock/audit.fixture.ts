import type { AuditEvent } from '../types/profileCenter.types'

export const auditEventsFixture: AuditEvent[] = [
  {
    id: 'audit-001',
    actorId: 'user-001',
    actorRole: 'homeowner',
    actionType: 'profile_workspace_loaded',
    targetType: 'user_profile',
    targetId: 'user-profile-001',
    reason: null,
    metadata: {
      source: 'profile-center',
    },
    createdAt: '2026-04-02T09:15:00.000Z',
    retentionUntil: '2033-04-02',
  },
  {
    id: 'audit-002',
    actorId: 'compliance-admin-001',
    actorRole: 'compliance_admin',
    actionType: 'trust_override_requested',
    targetType: 'trust_badge',
    targetId: 'trust-002',
    reason: 'manual review hold',
    metadata: {
      overrideRequestId: 'override-001',
    },
    createdAt: '2026-04-02T09:11:00.000Z',
    retentionUntil: '2033-04-02',
  },
]