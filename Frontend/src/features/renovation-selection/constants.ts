import type { RenovationModuleDefinition } from './types'

export const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'
export const RENOVATION_SELECTION_DRAFT_KEY = 'renovation-selection-draft'
export const SELECTION_TO_BUDGET_KEY = 'selection-to-budget-payload'

export const FIXED_MODULES: RenovationModuleDefinition[] = [
  {
    key: 'direct_cost',
    title: '直接费用',
    type: 'fixed',
    areaScope: 'whole_home_area',
    defaultSelected: true,
  },
  {
    key: 'water',
    title: '水工程',
    type: 'fixed',
    areaScope: 'whole_home_area',
    defaultSelected: false,
  },
  {
    key: 'electric',
    title: '电工程',
    type: 'fixed',
    areaScope: 'whole_home_area',
    defaultSelected: false,
  },
]

export const ROOM_MODULE_ORDER = [
  'living_dining',
  'master_bed',
  'secondary_bed',
  'kitchen',
  'bathroom',
  'balcony',
] as const
