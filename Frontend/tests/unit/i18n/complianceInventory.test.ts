import { describe, expect, it } from 'vitest'

import {
  getComplianceInventoryVersion,
  listComplianceInventory,
  resolveComplianceCopy,
} from '../../../src/i18n/complianceInventory'
import { resolveMessage } from '../../../src/i18n/messages'

describe('compliance inventory', () => {
  it('locks compliance-sensitive copy to versioned zh-HK entries', () => {
    const inventory = listComplianceInventory()

    expect(getComplianceInventoryVersion()).toMatch(/^\d{4}\.\d{2}\.\d{2}$/)
    expect(inventory.map((entry) => entry.key)).toEqual(
      expect.arrayContaining(['sessionExpiredTitle', 'accessDeniedTitle', 'contractManagementDisclaimer']),
    )

    const disclaimer = resolveComplianceCopy('contractManagementDisclaimer')

    expect(disclaimer).toMatchObject({
      locale: 'zh-HK',
      inventoryVersion: getComplianceInventoryVersion(),
    })
    expect(resolveMessage('contractManagementDisclaimer', 'en', 'legal')).toBe(disclaimer.text)
  })
})
