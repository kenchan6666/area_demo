import type { AdminCaseRecord } from '../types/profileCenter.types'

export const adminCasesFixture: AdminCaseRecord[] = [
  {
    id: 'admin-case-001',
    userProfileId: 'user-profile-001',
    caseType: 'verification_review',
    status: 'open',
    assignedAdminId: 'verification-admin-001',
    notes: [],
    escalationLevel: 'none',
    createdAt: '2026-04-02T09:05:00.000Z',
    updatedAt: '2026-04-02T09:05:00.000Z',
  },
]