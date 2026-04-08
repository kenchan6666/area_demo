export type CompliancePolicyTag = 'legal' | 'contractual' | 'regulatory'

export type ComplianceInventoryEntry = {
  key: string
  zhHKText: string
  appliesTo: string[]
  policyTag: CompliancePolicyTag
  version: string
  owner: string
  updatedAt: string
}

const INVENTORY_VERSION = '2026.04.04'

const complianceInventory: Record<string, ComplianceInventoryEntry> = {
  sessionExpiredTitle: {
    key: 'sessionExpiredTitle',
    zhHKText: '閒置逾時，請重新驗證以繼續受保護操作。',
    appliesTo: ['global-session', 'protected-actions'],
    policyTag: 'legal',
    version: INVENTORY_VERSION,
    owner: 'product-compliance',
    updatedAt: '2026-04-04T00:00:00+08:00',
  },
  accessDeniedTitle: {
    key: 'accessDeniedTitle',
    zhHKText: '存取被拒，請按照角色及資料範圍權限操作。',
    appliesTo: ['access-control', 'forbidden-page'],
    policyTag: 'regulatory',
    version: INVENTORY_VERSION,
    owner: 'product-compliance',
    updatedAt: '2026-04-04T00:00:00+08:00',
  },
  contractManagementDisclaimer: {
    key: 'contractManagementDisclaimer',
    zhHKText: '本平台只提供一般法律資訊與提醒，不構成個別法律意見。',
    appliesTo: ['contract-management'],
    policyTag: 'contractual',
    version: INVENTORY_VERSION,
    owner: 'product-compliance',
    updatedAt: '2026-04-04T00:00:00+08:00',
  },
}

export function listComplianceInventory() {
  return Object.values(complianceInventory).map((entry) => ({ ...entry }))
}

export function getComplianceInventoryVersion() {
  return INVENTORY_VERSION
}

export function resolveComplianceCopy(key: string) {
  const entry = complianceInventory[key]
  if (!entry) {
    throw new Error('compliance_inventory_key_missing')
  }

  return {
    text: entry.zhHKText,
    locale: 'zh-HK' as const,
    inventoryVersion: entry.version,
  }
}
