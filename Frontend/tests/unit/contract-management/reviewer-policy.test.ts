import { describe, expect, it } from 'vitest'

import { isReviewerRole, REVIEWER_ROLES } from '../../../src/features/contract-management/services/permissionPolicy'

describe('reviewer role policy', () => {
  it('identifies legal and consultant as reviewer roles', () => {
    expect(isReviewerRole('legal')).toBe(true)
    expect(isReviewerRole('consultant')).toBe(true)
  })

  it('does not classify owner or contractor as reviewer', () => {
    expect(isReviewerRole('owner')).toBe(false)
    expect(isReviewerRole('contractor')).toBe(false)
  })

  it('REVIEWER_ROLES contains legal and consultant', () => {
    expect(REVIEWER_ROLES).toContain('legal')
    expect(REVIEWER_ROLES).toContain('consultant')
  })

  it('unknown role is not a reviewer', () => {
    expect(isReviewerRole('admin')).toBe(false)
    expect(isReviewerRole('')).toBe(false)
  })
})
