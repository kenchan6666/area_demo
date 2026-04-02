import type { WorkItemTemplate } from '../types/timeline'

export const TOTAL_CALENDAR_DAYS = 45

export const WORK_ITEM_TEMPLATE: WorkItemTemplate[] = [
  { itemCode: 'setting_out', sequence: 1, nameZhHk: '放樣工程', defaultDurationDays: 2, dependencies: [], conflictGroup: 'prep' },
  { itemCode: 'demolition', sequence: 2, nameZhHk: '清拆工程', defaultDurationDays: 4, dependencies: ['setting_out'], conflictGroup: 'demolition' },
  { itemCode: 'masonry', sequence: 3, nameZhHk: '泥水工程', defaultDurationDays: 5, dependencies: ['demolition'], conflictGroup: 'wet' },
  { itemCode: 'plumbing_electrical', sequence: 4, nameZhHk: '水電工程', defaultDurationDays: 5, dependencies: ['demolition'], conflictGroup: 'mep' },
  { itemCode: 'waterproofing', sequence: 5, nameZhHk: '防水工程', defaultDurationDays: 3, dependencies: ['masonry'], conflictGroup: 'wet' },
  { itemCode: 'tiling', sequence: 6, nameZhHk: '鋪磚工程', defaultDurationDays: 4, dependencies: ['waterproofing'], conflictGroup: 'wet' },
  { itemCode: 'ceiling', sequence: 7, nameZhHk: '天花工程', defaultDurationDays: 3, dependencies: ['plumbing_electrical'], conflictGroup: 'ceiling' },
  { itemCode: 'carpentry', sequence: 8, nameZhHk: '木作工程', defaultDurationDays: 6, dependencies: ['ceiling'], conflictGroup: 'finish_a' },
  { itemCode: 'painting', sequence: 9, nameZhHk: '油漆工程', defaultDurationDays: 5, dependencies: ['tiling'], conflictGroup: 'finish_a' },
  { itemCode: 'flooring', sequence: 10, nameZhHk: '地板工程', defaultDurationDays: 3, dependencies: ['painting'], conflictGroup: 'finish_b' },
  { itemCode: 'doors_windows', sequence: 11, nameZhHk: '門窗工程', defaultDurationDays: 3, dependencies: ['painting'], conflictGroup: 'finish_b' },
  { itemCode: 'kitchen_install', sequence: 12, nameZhHk: '廚櫃安裝', defaultDurationDays: 2, dependencies: ['carpentry'], conflictGroup: 'fixture', optional: true },
  { itemCode: 'sanitary_install', sequence: 13, nameZhHk: '潔具安裝', defaultDurationDays: 2, dependencies: ['tiling'], conflictGroup: 'fixture', optional: true },
  { itemCode: 'final_cleaning', sequence: 14, nameZhHk: '完工清潔', defaultDurationDays: 1, dependencies: ['flooring', 'doors_windows'], conflictGroup: 'closing' },
  { itemCode: 'handover', sequence: 15, nameZhHk: '交付驗收', defaultDurationDays: 1, dependencies: ['final_cleaning'], conflictGroup: 'closing' },
]
