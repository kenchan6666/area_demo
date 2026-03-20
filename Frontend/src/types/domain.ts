export type RoleType = 'owner' | 'contractor' | 'cs_lawyer' | 'admin'

export type ViewportMode = 'mobile' | 'tablet' | 'desktop'

export type ScopeType = 'assigned_project' | 'organization' | 'regional' | 'platform'

export type SupportedLocale = 'zh-HK' | 'en' | 'zh-GB'

export type RiskState = 'normal' | 'orange' | 'red'

export type VerificationState = 'pending' | 'verified' | 'rejected'

export type VisibilityBehavior = 'visible' | 'hidden' | 'disabled' | 'read_only' | 'forbidden'

export type PortalLayoutProfile = {
  id: string
  roleType: RoleType
  viewportMode: ViewportMode
  regions: {
    topNav: boolean
    sideNav: boolean
    content: boolean
    quickTools: boolean
    footer: boolean
  }
  spacingRules: {
    padding: number
    gutter: number
    maxContentWidth: number
  }
  navigationPattern: 'side_menu' | 'tab_bar' | 'collapsed_side_menu'
  createdAt: string
  updatedAt: string
}

export type RoleVisibilityRule = {
  id: string
  roleType: RoleType
  accountRiskState: RiskState
  verificationState: VerificationState
  scopeType: ScopeType
  targetType: 'route' | 'module' | 'action' | 'field'
  targetKey: string
  behavior: VisibilityBehavior
  reasonCode?: string
}

export type RiskStateIndicator = {
  id: string
  contextType: 'budget' | 'timeline' | 'contractor_profile' | 'dashboard'
  status: 'safe' | 'warning' | 'critical'
  thresholdType: 'budget_variance' | 'delay_days' | 'quality_issue'
  thresholdValue: number
  displayStyle: {
    colorToken: string
    iconToken: string
    animationToken: string
  }
  messageKey: string
}

export type ToolStateRecord = {
  id: string
  projectId: string
  toolType: 'floor_plan' | 'gantt' | 'budget' | 'acceptance'
  status: 'draft' | 'active' | 'locked' | 'pending_review' | 'completed'
  lockReason?: string
  warningFlags?: string[]
  lastUpdatedByRole: RoleType
  updatedAt: string
}

export type EvidenceArtifact = {
  id: string
  artifactType: 'contract' | 'progress_photo' | 'chat_record' | 'pdf_export'
  projectId: string
  sourceRecordId: string
  integrityHash: string
  timestamp: string
  admissibilityFlag: boolean
  retentionUntil: string
  maskingProfileId?: string
  exportStatus: 'available' | 'queued' | 'failed'
}

export type LocalizationProfile = {
  id: string
  defaultLocale: 'zh-HK'
  enabledLocales: Array<'zh-HK' | 'en' | 'zh-GB'>
  legalCopyLocale: 'zh-HK'
  nonLegalLocalePolicy: 'configured_context_only'
  terminologySetVersion: string
}

export type SessionSecurityPolicy = {
  id: string
  idleTimeoutMinutes: 30
  warningLeadSeconds?: number
  protectedActionList: string[]
  reauthRequired: boolean
}

export type OwnerSessionContext = {
  ownerId: string
  role: 'owner'
  dataScope: 'personal'
  locale: SupportedLocale
  activeProjectId: string
}

export type Project = {
  projectId: string
  ownerId: string
  name: string
  status: 'planning' | 'active' | 'paused' | 'completed'
  riskState: 'none' | 'warning' | 'critical'
}

export type ActiveProjectContext = {
  ownerId: string
  selectedProjectId: string
  updatedAt: string
}

export type ChatbotServiceStatus = {
  status: 'healthy' | 'degraded' | 'unavailable'
  monthlyAvailabilityPct: number
  outageMessage?: string
  fallbackSupportRoute: string
}

export type OwnerNavigationItem = {
  navKey: string
  label: string
  route: string
  visibility: 'visible' | 'hidden'
  accessOnDirectRoute: 'allowed' | 'forbidden'
  area: 'navbar' | 'sidebar'
}
