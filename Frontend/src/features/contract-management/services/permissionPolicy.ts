export function canViewEvidence(isCaseRelatedRole: boolean) {
  return isCaseRelatedRole
}

export function canManageEvidence(actorId: string, uploaderId: string, ownerId: string) {
  return actorId === uploaderId || actorId === ownerId
}

export const REVIEWER_ROLES = ['legal', 'consultant'] as const
export type ReviewerRole = (typeof REVIEWER_ROLES)[number]

export function isReviewerRole(roleType: string): roleType is ReviewerRole {
  return (REVIEWER_ROLES as readonly string[]).includes(roleType)
}