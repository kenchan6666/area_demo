import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  endInitialLoadTrace,
  getTelemetryBuffer,
  startInitialLoadTrace,
} from '../../src/services/performanceTelemetry'

describe('dashboard load performance gate', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('captures dashboard load under the 3 second p95 threshold', () => {
    vi.spyOn(performance, 'now').mockReturnValueOnce(100).mockReturnValueOnce(2650)

    startInitialLoadTrace('owner_dashboard')
    const duration = endInitialLoadTrace('owner_dashboard')

    expect(duration).not.toBeNull()
    expect(duration!).toBeLessThanOrEqual(3000)
    expect(getTelemetryBuffer().at(-1)?.metadata?.durationMs).toBe(2550)
  })
})