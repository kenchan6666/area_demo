import { beforeEach, describe, expect, test } from 'vitest'

import { ensureReviewNoteRequired, shouldEscalateVerificationCase } from '../../../src/features/profile-center/services/policyGuards'
import { deriveTrustBadgeState } from '../../../src/features/profile-center/services/trustMockService'
import { resetProfileCenterStore } from '../../../src/features/profile-center/state/profileCenterStore'
import { trustBadgeStatesFixture } from '../../../src/features/profile-center/mock/trust.fixture'
import { verificationCasesFixture } from '../../../src/features/profile-center/mock/verification.fixture'

describe('verification and trust policies', () => {
  beforeEach(() => {
    resetProfileCenterStore()
  })

  test('detects overdue verification cases for escalation', () => {
    expect(shouldEscalateVerificationCase(verificationCasesFixture[0], '2026-04-05T10:00:00.000Z')).toBe(true)
  })

  test('requires review note for rejection and resubmission decisions', () => {
    expect(() => ensureReviewNoteRequired('resubmission_required', '')).toThrow('verification_review_note_required')
    expect(() => ensureReviewNoteRequired('approved', '')).not.toThrow()
  })

  test('derives review-required trust state for escalated verification cases', () => {
    const result = deriveTrustBadgeState(
      trustBadgeStatesFixture[0],
      [
        {
          ...verificationCasesFixture[0],
          status: 'escalated',
        },
      ],
      76,
    )

    expect(result.eligibilityStatus).toBe('review_required')
    expect(result.visibilityStatus).toBe('hidden')
    expect(result.eligibilityReasons).toContain('verification-escalated')
  })
})