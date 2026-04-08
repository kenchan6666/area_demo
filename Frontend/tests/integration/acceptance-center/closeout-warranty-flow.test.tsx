import { beforeEach, describe, expect, it } from 'vitest'

import { closeoutMockService } from '../../../src/features/acceptance-center/services/closeoutMockService'
import { resetDb } from '../../../src/features/acceptance-center/state/mockDb'

describe('closeout and warranty flow', () => {
  beforeEach(() => {
    resetDb()
  })

  it('generates package and exports archive', async () => {
    const generated = await closeoutMockService.generateCloseoutPackage('accept-case-hk-001')
    const exported = await closeoutMockService.exportCloseoutPackage(
      generated.closeoutPackage.closeoutPackageId,
      'project_archive',
    )

    expect(exported.status).toBe('ready')
  })
})
