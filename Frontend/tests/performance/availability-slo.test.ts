import { describe, expect, it } from 'vitest'

function calculateAvailability(uptimeMinutes: number, totalMinutes: number) {
  return (uptimeMinutes / totalMinutes) * 100
}

describe('availability slo gate', () => {
  it('meets the 99.5% monthly uptime threshold', () => {
    const monthlyMinutes = 30 * 24 * 60
    const uptime = monthlyMinutes - 180

    expect(calculateAvailability(uptime, monthlyMinutes)).toBeGreaterThanOrEqual(99.5)
  })
})