import type { ModuleKey } from './types'

type RoomAliasRule = {
  alias: string
  moduleKey: ModuleKey
}

const RULES: RoomAliasRule[] = [
  { alias: 'masterbed', moduleKey: 'master_bed' },
  { alias: 'master', moduleKey: 'master_bed' },
  { alias: '主卧', moduleKey: 'master_bed' },
  { alias: '主臥', moduleKey: 'master_bed' },

  { alias: 'bed', moduleKey: 'secondary_bed' },
  { alias: '次卧', moduleKey: 'secondary_bed' },
  { alias: '次臥', moduleKey: 'secondary_bed' },

  { alias: 'kit', moduleKey: 'kitchen' },
  { alias: 'kitchen', moduleKey: 'kitchen' },
  { alias: '厨房', moduleKey: 'kitchen' },
  { alias: '廚房', moduleKey: 'kitchen' },

  { alias: 'bath', moduleKey: 'bathroom' },
  { alias: 'bathroom', moduleKey: 'bathroom' },
  { alias: '卫生间', moduleKey: 'bathroom' },
  { alias: '衛生間', moduleKey: 'bathroom' },
  { alias: '厕所', moduleKey: 'bathroom' },
  { alias: '廁所', moduleKey: 'bathroom' },

  { alias: 'living', moduleKey: 'living_dining' },
  { alias: 'dining', moduleKey: 'living_dining' },
  { alias: '客厅', moduleKey: 'living_dining' },
  { alias: '客廳', moduleKey: 'living_dining' },
  { alias: '客饭厅', moduleKey: 'living_dining' },
  { alias: '客飯廳', moduleKey: 'living_dining' },

  { alias: 'balcony', moduleKey: 'balcony' },
  { alias: '阳台', moduleKey: 'balcony' },
  { alias: '陽台', moduleKey: 'balcony' },
]

function normalize(value: string): string {
  return value.toLowerCase().replace(/[\s_-]/g, '')
}

export function resolveRoomModuleKey(roomName: string): {
  moduleKey: ModuleKey | null
  requiresConfirmation: boolean
} {
  const normalized = normalize(roomName)
  const matched = RULES.filter((rule) => normalized.includes(normalize(rule.alias)))
  if (matched.length === 1) {
    return { moduleKey: matched[0].moduleKey, requiresConfirmation: false }
  }
  if (matched.length > 1) {
    return { moduleKey: null, requiresConfirmation: true }
  }
  return { moduleKey: null, requiresConfirmation: true }
}
