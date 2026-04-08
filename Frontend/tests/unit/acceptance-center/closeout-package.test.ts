import { beforeEach, describe, expect, it } from 'vitest'

import { closeoutMockService } from '../../../src/features/acceptance-center/services/closeoutMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('closeout package', () => {
  beforeEach(() => {
    resetDb()
  })

  it('generates closeout package with required include summary', async () => {
    const result = await closeoutMockService.generateCloseoutPackage('accept-case-hk-001')
    expect(result.closeoutPackage.exportStatus).toBe('ready')
    expect(result.includeSummary.checklistIncluded).toBe(true)
  })
})
