import type { ModuleKey } from './types'

type RoomAliasRule = {
  alias: string
  moduleKey: ModuleKey
}

const RULES: RoomAliasRule[] = [
  // ── Master bedroom ───────────────────────────────────────────────────────
  { alias: 'masterbedrm', moduleKey: 'master_bed' },  // "MASTER BED RM"
  { alias: 'masterbedroom', moduleKey: 'master_bed' },
  { alias: 'masterbed', moduleKey: 'master_bed' },
  { alias: 'master', moduleKey: 'master_bed' },
  { alias: '主人房', moduleKey: 'master_bed' },        // HK common term
  { alias: '主卧', moduleKey: 'master_bed' },
  { alias: '主臥', moduleKey: 'master_bed' },

  // ── Secondary bedroom ────────────────────────────────────────────────────
  { alias: 'bedroom', moduleKey: 'secondary_bed' },
  { alias: 'bedrm', moduleKey: 'secondary_bed' },
  { alias: 'bed', moduleKey: 'secondary_bed' },
  { alias: '睡房', moduleKey: 'secondary_bed' },       // HK common term
  { alias: '次卧', moduleKey: 'secondary_bed' },
  { alias: '次臥', moduleKey: 'secondary_bed' },

  // ── Kitchen ──────────────────────────────────────────────────────────────
  { alias: 'kitchen', moduleKey: 'kitchen' },
  { alias: 'kit', moduleKey: 'kitchen' },
  { alias: '廚房', moduleKey: 'kitchen' },
  { alias: '厨房', moduleKey: 'kitchen' },

  // ── Bathroom ─────────────────────────────────────────────────────────────
  { alias: 'bathroom', moduleKey: 'bathroom' },
  { alias: 'bath', moduleKey: 'bathroom' },
  { alias: 'wc', moduleKey: 'bathroom' },
  { alias: '廁所', moduleKey: 'bathroom' },
  { alias: '厕所', moduleKey: 'bathroom' },
  { alias: '衛生間', moduleKey: 'bathroom' },
  { alias: '卫生间', moduleKey: 'bathroom' },

  // ── Living / Dining ──────────────────────────────────────────────────────
  { alias: 'living', moduleKey: 'living_dining' },
  { alias: 'dining', moduleKey: 'living_dining' },
  { alias: '客飯廳', moduleKey: 'living_dining' },
  { alias: '客饭厅', moduleKey: 'living_dining' },
  { alias: '客廳', moduleKey: 'living_dining' },
  { alias: '客厅', moduleKey: 'living_dining' },
  { alias: '飯廳', moduleKey: 'living_dining' },
  { alias: '饭厅', moduleKey: 'living_dining' },

  // ── Balcony ──────────────────────────────────────────────────────────────
  { alias: 'balcony', moduleKey: 'balcony' },
  { alias: '陽台', moduleKey: 'balcony' },
  { alias: '阳台', moduleKey: 'balcony' },
  { alias: '露台', moduleKey: 'balcony' },
]

function normalize(value: string): string {
  return value.toLowerCase().replace(/[\s_&/-]/g, '')
}

export function resolveRoomModuleKey(roomName: string): {
  moduleKey: ModuleKey | null
  requiresConfirmation: boolean
} {
  const normalized = normalize(roomName)
  const matched = RULES.filter((rule) => normalized.includes(normalize(rule.alias)))

  if (matched.length === 0) {
    return { moduleKey: null, requiresConfirmation: true }
  }

  // Deduplicate: if all matches point to the same moduleKey, not ambiguous
  const uniqueKeys = [...new Set(matched.map((r) => r.moduleKey))]
  if (uniqueKeys.length === 1) {
    return { moduleKey: uniqueKeys[0], requiresConfirmation: false }
  }

  // Multiple different moduleKeys → use the rule with the LONGEST alias (most specific)
  const best = matched.reduce((a, b) =>
    normalize(a.alias).length >= normalize(b.alias).length ? a : b,
  )
  return { moduleKey: best.moduleKey, requiresConfirmation: false }
}
