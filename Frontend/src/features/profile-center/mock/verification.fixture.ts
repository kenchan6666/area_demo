import type { VerificationCase } from '../types/profileCenter.types'

export const verificationCasesFixture: VerificationCase[] = [
  {
    id: 'verification-case-001',
    userProfileId: 'user-profile-001',
    caseType: 'identity',
    submittedItems: [
      {
        itemCode: 'hkid',
        evidenceRef: 'file-hkid-001',
      },
    ],
    status: 'pending_review',
    reviewerId: null,
    reviewNote: null,
    submittedAt: '2026-04-01T10:00:00.000Z',
    reviewedAt: null,
    escalationDueAt: '2026-04-04T09:00:00.000Z',
    escalatedAt: null,
    updatedAt: '2026-04-02T10:00:00.000Z',
  },
]