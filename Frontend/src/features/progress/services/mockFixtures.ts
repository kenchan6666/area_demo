import type { TimelineGenerationRequest } from '../types/timeline'

export const DEFAULT_TIMELINE_REQUEST: TimelineGenerationRequest = {
  projectId: 'proj-hk-001',
  startDate: '2026-06-01',
  sizeRange: '500_800_sqft',
  calendarMode: 'fixed_45',
  holidays: ['2026-07-01'],
  optionalItems: ['kitchen_install', 'sanitary_install'],
}

export const NO_OPTIONAL_ITEMS_REQUEST: TimelineGenerationRequest = {
  ...DEFAULT_TIMELINE_REQUEST,
  optionalItems: [],
}
