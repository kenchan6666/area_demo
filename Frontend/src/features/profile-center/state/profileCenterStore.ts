import { adminCasesFixture } from '../mock/adminCases.fixture'
import { auditEventsFixture } from '../mock/audit.fixture'
import { linkedOperationalRecordsFixture, roleExtensionsFixture, userProfilesFixture } from '../mock/profiles.fixture'
import { notificationPreferencesFixture, securityPreferencesFixture, trustBadgeStatesFixture } from '../mock/trust.fixture'
import { verificationCasesFixture } from '../mock/verification.fixture'
import type {
  AdminCaseRecord,
  AuditEvent,
  LinkedOperationalRecord,
  NotificationPreferenceSet,
  ProfileCenterWorkspace,
  RoleExtensionProfile,
  SecurityPreferenceSet,
  TrustBadgeState,
  UserProfile,
  VerificationCase,
} from '../types/profileCenter.types'

interface InternalProfileCenterState {
  userProfiles: UserProfile[]
  roleExtensions: RoleExtensionProfile[]
  verificationCases: VerificationCase[]
  trustBadgeStates: TrustBadgeState[]
  securityPreferences: SecurityPreferenceSet[]
  notificationPreferences: NotificationPreferenceSet[]
  linkedRecords: LinkedOperationalRecord[]
  adminCases: AdminCaseRecord[]
  auditEvents: AuditEvent[]
}

function cloneState(): InternalProfileCenterState {
  return {
    userProfiles: structuredClone(userProfilesFixture),
    roleExtensions: structuredClone(roleExtensionsFixture),
    verificationCases: structuredClone(verificationCasesFixture),
    trustBadgeStates: structuredClone(trustBadgeStatesFixture),
    securityPreferences: structuredClone(securityPreferencesFixture),
    notificationPreferences: structuredClone(notificationPreferencesFixture),
    linkedRecords: structuredClone(linkedOperationalRecordsFixture),
    adminCases: structuredClone(adminCasesFixture),
    auditEvents: structuredClone(auditEventsFixture),
  }
}

const state: InternalProfileCenterState = cloneState()

export function resetProfileCenterStore(): void {
  Object.assign(state, cloneState())
}

export function getProfileCenterState(): InternalProfileCenterState {
  return state
}

export function nextRecordVersion(currentVersion: number): number {
  return currentVersion + 1
}

export function isStaleVersion(currentVersion: number, incomingVersion: number): boolean {
  return incomingVersion !== currentVersion
}

export function requireMatchingVersion(currentVersion: number, incomingVersion: number): void {
  if (isStaleVersion(currentVersion, incomingVersion)) {
    throw new Error('profile_conflict_version_mismatch')
  }
}

export function selectPrimaryProfile(userProfileId = 'user-profile-001'): UserProfile {
  const profile = state.userProfiles.find((item) => item.id === userProfileId)
  if (!profile) {
    throw new Error('profile_not_found')
  }

  return profile
}

export function selectRoleExtensions(userProfileId = 'user-profile-001'): RoleExtensionProfile[] {
  return state.roleExtensions.filter((item) => item.userProfileId === userProfileId)
}

export function selectVerificationCases(userProfileId = 'user-profile-001'): VerificationCase[] {
  return state.verificationCases.filter((item) => item.userProfileId === userProfileId)
}

export function selectTrustBadgeState(userProfileId = 'user-profile-001'): TrustBadgeState {
  const trust = state.trustBadgeStates.find((item) => item.userProfileId === userProfileId)
  if (!trust) {
    throw new Error('trust_badge_not_found')
  }

  return trust
}

export function selectSecurityPreferences(userProfileId = 'user-profile-001'): SecurityPreferenceSet {
  const preferences = state.securityPreferences.find((item) => item.userProfileId === userProfileId)
  if (!preferences) {
    throw new Error('security_preferences_not_found')
  }

  return preferences
}

export function selectNotificationPreferences(userProfileId = 'user-profile-001'): NotificationPreferenceSet {
  const preferences = state.notificationPreferences.find((item) => item.userProfileId === userProfileId)
  if (!preferences) {
    throw new Error('notification_preferences_not_found')
  }

  return preferences
}

export function selectLinkedRecords(userProfileId = 'user-profile-001'): LinkedOperationalRecord[] {
  return state.linkedRecords.filter((item) => item.userProfileId === userProfileId)
}

export function selectAdminCases(userProfileId?: string): AdminCaseRecord[] {
  if (!userProfileId) {
    return state.adminCases
  }

  return state.adminCases.filter((item) => item.userProfileId === userProfileId)
}

export function selectAuditEvents(targetId?: string): AuditEvent[] {
  if (!targetId) {
    return state.auditEvents
  }

  return state.auditEvents.filter((item) => item.targetId === targetId)
}

export function selectOverallCompleteness(userProfileId = 'user-profile-001'): number {
  const profile = selectPrimaryProfile(userProfileId)
  const roleExtensions = selectRoleExtensions(userProfileId)

  const baseCompleteness = profile.completenessPercent
  if (roleExtensions.length === 0) {
    return baseCompleteness
  }

  const roleAverage =
    roleExtensions.reduce((sum, item) => sum + item.completionPercent, 0) / roleExtensions.length

  return Math.round((baseCompleteness + roleAverage) / 2)
}

export function selectMissingItems(userProfileId = 'user-profile-001'): string[] {
  const missing = selectRoleExtensions(userProfileId)
    .filter((item) => item.validationStatus !== 'valid')
    .flatMap((item) => item.requiredFields.map((field) => `${item.roleCode}:${field}`))

  if (selectPrimaryProfile(userProfileId).mobile.trim().length === 0) {
    missing.push('shared:mobile')
  }

  return missing
}

export function selectProfileWorkspace(userProfileId = 'user-profile-001'): ProfileCenterWorkspace {
  return {
    userProfile: selectPrimaryProfile(userProfileId),
    roleExtensions: selectRoleExtensions(userProfileId),
    trustBadge: selectTrustBadgeState(userProfileId),
    verificationCases: selectVerificationCases(userProfileId),
    securityPreferences: selectSecurityPreferences(userProfileId),
    notificationPreferences: selectNotificationPreferences(userProfileId),
    linkedRecords: selectLinkedRecords(userProfileId),
    adminCases: selectAdminCases(userProfileId),
    auditEvents: selectAuditEvents(),
  }
}

export function setUserProfiles(next: UserProfile[]): void {
  state.userProfiles = next
}

export function setRoleExtensions(next: RoleExtensionProfile[]): void {
  state.roleExtensions = next
}

export function setVerificationCases(next: VerificationCase[]): void {
  state.verificationCases = next
}

export function setTrustBadgeStates(next: TrustBadgeState[]): void {
  state.trustBadgeStates = next
}

export function setSecurityPreferences(next: SecurityPreferenceSet[]): void {
  state.securityPreferences = next
}

export function setNotificationPreferences(next: NotificationPreferenceSet[]): void {
  state.notificationPreferences = next
}

export function setLinkedRecords(next: LinkedOperationalRecord[]): void {
  state.linkedRecords = next
}

export function setAdminCases(next: AdminCaseRecord[]): void {
  state.adminCases = next
}

export function setAuditEvents(next: AuditEvent[]): void {
  state.auditEvents = next
}

export function appendAuditEvent(event: AuditEvent): void {
  state.auditEvents = [...state.auditEvents, event]
}