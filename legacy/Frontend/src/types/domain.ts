export type RoleType = 'owner' | 'contractor' | 'cs_lawyer' | 'admin'

export type ViewportMode = 'mobile' | 'tablet' | 'desktop'

export type ScopeType = 'assigned_project' | 'organization' | 'regional' | 'platform'

export type SupportedLocale = 'zh-HK' | 'en' | 'zh-CN'

export type LocaleSelectorLabel = '繁' | 'EN' | '简'

export type LocaleSelectorOption = {
  value: SupportedLocale
  label: LocaleSelectorLabel
  isDefault: boolean
}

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
  enabledLocales: Array<'zh-HK' | 'en' | 'zh-CN'>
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

export type AnalyzeMode = 'production' | 'verify'

export type DoorClosureMeta = {
  enabled: boolean
  strategy: string
  candidate_count?: number
  bridged_count?: number
  door_symbol_count?: number
  yolo_detected_doors?: number
  effective_closed_openings?: number
  rejected_corridor_count?: number
  rejected_uncertain_count?: number
  legacy_strategy?: string
}

export type PostfixPolygonMeta = {
  applied: boolean
  strategy?: string
  source?: 'postfix_polygon' | 'legacy_closed_wall_mask'
  total_polygons?: number
  changed_polygons?: number
  ocr_remap_applied?: boolean
}

// Phase 6: vector_region types (FR-002, FR-004)
export type AnalyzeUnit = 'sqft' | 'ping' | 'm2'

export type VectorRegion = {
  type: 'polygon'
  coordinates: [number, number][]
  simplification_tolerance?: number | null
}

export type WallSegment = {
  segment_id: string
  length_real: number
  length_unit: AnalyzeUnit
  coords_start: [number, number]
  coords_end: [number, number]
  is_shared?: boolean
  neighbor_room_id?: string | null
  neighbor_room_name?: string | null
}

export type RoomMeasurements = {
  area_real?: number | null
  area_unit?: AnalyzeUnit | null
  wall_segments: WallSegment[]
}

export type AnalyzeRoom = {
  name: string
  room_index?: number | null
  area_sqft: number
  area_ping: number
  area_ratio?: number | null
  room_layer?: string | null
  // Phase 6: vector boundary
  vector_region?: VectorRegion | null
  // Phase 7: wall segment lengths
  measurements?: RoomMeasurements | null
}

export type AnalyzeResponse = {
  analysis_id: string
  rooms: AnalyzeRoom[]
  total_area_sqft: number
  total_area_ping: number
  total_area_input?: number | null
  original_image_base64?: string
  mask_base64?: string
  segmentation_mask_base64?: string
  closed_wall_mask_base64?: string
  door_closure_overlay_base64?: string
  ocr_detected_labels?: string[]
  message?: string | null
  mode: AnalyzeMode
  analysis_version?: string | null
  // Image pixel dimensions for accurate SVG overlay alignment
  image_width?: number | null
  image_height?: number | null
  door_closure_meta?: DoorClosureMeta | null
  postfix_polygon_meta?: PostfixPolygonMeta | null
  closed_wall_mask_meta?: Record<string, unknown> | null
}

export type ProgressWorkType = 'hacking' | 'mep' | 'masonry' | 'painting' | 'carpentry'

export type ProgressWorkItem = {
  room_id: string
  room_name: string
  work_type: ProgressWorkType
  done: boolean
}

export type ProgressState = {
  analysis_id: string
  items: ProgressWorkItem[]
  analysis_snapshot?: AnalyzeResponse | null
  updated_at?: string | null
}

export type BudgetLevel = 'low' | 'medium' | 'high'
export type BudgetAreaUnit = 'sqft' | 'ping' | 'm2'
export type BudgetWorkType = 'demolition' | 'mep' | 'masonry' | 'painting' | 'carpentry'
export type BudgetRoomStatus = 'matched' | 'unmatched' | 'invalid_area' | 'rule_conflict'
export type BudgetDeviationBand = 'normal' | 'warning' | 'alert'

export type BudgetAliasMapItem = {
  alias: string
  room_type: string
}

export type BudgetUnitCostRuleItem = {
  room_type: string
  level: BudgetLevel
  unit_price: number
  currency: string
  area_unit: BudgetAreaUnit
  enabled: boolean
}

export type BudgetWorkBreakdownRuleItem = {
  room_type: string
  weights: Record<BudgetWorkType, number>
}

export type BudgetRoomInput = {
  room_id: string
  name: string
  area: {
    value: number
    unit: BudgetAreaUnit
  }
}

export type BudgetActualQuoteItem = {
  target_scope: 'total' | 'room' | 'work'
  target_id: string
  amount: number
}

export type BudgetEstimateRequest = {
  analysis_id: string
  level: BudgetLevel
  currency: string
  reference_mode: string
  rooms: BudgetRoomInput[]
  alias_map: BudgetAliasMapItem[]
  unit_cost_rules: BudgetUnitCostRuleItem[]
  work_breakdown_rules: BudgetWorkBreakdownRuleItem[]
  actual_quotes: BudgetActualQuoteItem[]
}

export type BudgetWorkItem = {
  room_id: string
  work_type: BudgetWorkType
  ratio: number
  amount: number
}

export type BudgetRoomResultItem = {
  room_id: string
  raw_name: string
  room_type?: string | null
  area: {
    value: number
    unit: BudgetAreaUnit
  }
  unit_price?: number | null
  room_amount?: number | null
  status: BudgetRoomStatus
  status_reason?: string | null
  work_items: BudgetWorkItem[]
}

export type BudgetSummary = {
  total_amount: number
  matched_count: number
  unmatched_count: number
  invalid_count: number
}

export type BudgetDeviationItem = {
  target_scope: 'total' | 'room' | 'work'
  target_id: string
  reference_amount: number
  actual_amount: number
  deviation_rate: number
  band: BudgetDeviationBand
  message: string
}

export type BudgetEstimateResponse = {
  analysis_id: string
  level: BudgetLevel
  currency: string
  summary: BudgetSummary
  rooms: BudgetRoomResultItem[]
  deviations: BudgetDeviationItem[]
  visualization: {
    top_rooms: Array<{ room_id: string; amount: number }>
    work_distribution: Array<{ work_type: string; amount: number; share: number }>
  }
}

// ─── Feature 013: Renovation Selection ────────────────────────────────────────

export type WorkRoomType =
  | 'master_bedroom'
  | 'bedroom'
  | 'living_dining'
  | 'kitchen'
  | 'bathroom'
  | 'balcony'
  | 'all'
  | 'unknown'

export type PricingBasis = 'per_sqm' | 'fixed'

export type RenovationItem = {
  id: string
  name: string
  unit: string
  clientUnitPrice: number
  basis: PricingBasis
  remark?: string
}

export type RenovationSection = {
  id: string
  name: string
  isFixedModule: boolean
  roomTypes: WorkRoomType[]
  items: RenovationItem[]
}

export type RoomRenovationModule = {
  moduleKey: string
  sectionId: string
  sectionName: string
  roomIndex: number
  roomName: string
  roomAreaSqm: number
  items: RenovationItem[]
}

export type PersistedRenovationState = {
  analysis_id: string
  checkedItems: Record<string, boolean>
  unitPreference: 'sqm' | 'sqft'
  savedAt: number
}

export type RenovationQuoteLineItem = {
  sectionName: string
  roomName: string
  itemName: string
  unit: string
  quantity: number
  unitPrice: number
  totalPrice: number
  basis: PricingBasis
}
