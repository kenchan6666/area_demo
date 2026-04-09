import type { AnalyzeResponse } from '../../types/domain'

export type RenovationTier = 'low' | 'medium' | 'high'

export type ModuleKey =
  | 'direct_cost'
  | 'water'
  | 'electric'
  | 'living_dining'
  | 'master_bed'
  | 'secondary_bed'
  | 'kitchen'
  | 'bathroom'
  | 'balcony'
  | 'pending_confirmation'

export type AreaScope = 'room_area' | 'whole_home_area' | 'manual'

export type QuantityMode = 'area_driven' | 'manual'

export type ModuleType = 'fixed' | 'room' | 'pending'

export type RenovationModuleDefinition = {
  key: ModuleKey
  title: string
  type: ModuleType
  areaScope: AreaScope
  defaultSelected: boolean
}

export type RenovationCatalogItem = {
  id: string
  moduleKey: ModuleKey
  itemName: string
  unit: string
  unitPrice: number
  notes?: string
  quantityMode: QuantityMode
}

export type RenovationSelectionItem = RenovationCatalogItem & {
  selected: boolean
  tier: RenovationTier
  quantity: number
}

export type SelectionDraft = {
  analysis: AnalyzeResponse
  items: RenovationSelectionItem[]
  unresolvedRoomNames: string[]
}
