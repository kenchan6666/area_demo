import type { LinkedOperationalRecord, RoleExtensionProfile, UserProfile } from '../types/profileCenter.types'

const now = '2026-04-04T10:00:00.000Z'

export const userProfilesFixture: UserProfile[] = [
  {
    id: 'user-profile-001',
    accountId: 'acct-001',
    displayName: 'Chan Ho Ming',
    legalName: 'Chan Ho Ming',
    email: 'owner@example.com',
    mobile: '+85291234567',
    avatarUrl: null,
    locale: 'zh-HK',
    timezone: 'Asia/Hong_Kong',
    profileStatus: 'active',
    completenessPercent: 62,
    retentionUntil: '2033-04-04',
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
    version: 3,
  },
]

export const roleExtensionsFixture: RoleExtensionProfile[] = [
  {
    id: 'role-ext-001',
    userProfileId: 'user-profile-001',
    roleCode: 'property-manager',
    extensionData: {
      organizationName: 'Harbour Property Services',
    },
    requiredFields: ['serviceHotline'],
    completionPercent: 80,
    validationStatus: 'incomplete',
    updatedAt: now,
    version: 1,
  },
  {
    id: 'role-ext-002',
    userProfileId: 'user-profile-001',
    roleCode: 'homeowner',
    extensionData: {
      preferredContact: 'email',
    },
    requiredFields: [],
    completionPercent: 100,
    validationStatus: 'valid',
    updatedAt: now,
    version: 1,
  },
]

export const linkedOperationalRecordsFixture: LinkedOperationalRecord[] = [
  {
    id: 'linked-project-001',
    userProfileId: 'user-profile-001',
    sourceType: 'project',
    sourceId: 'proj-hk-001',
    status: 'active',
    summary: '九龍塘住宅翻新',
    lastUpdatedAt: now,
  },
]