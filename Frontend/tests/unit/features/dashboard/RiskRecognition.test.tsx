import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { RiskBanner } from '../../../../src/features/dashboard/components/RiskBanner'

describe('risk recognition harness', () => {
  it('renders critical risk state and action cue within 5 seconds', () => {
    const startedAt = performance.now()

    render(
      <RiskBanner
        risk={{
          level: 'critical',
          title: '項目風險預警',
          message: '預算和工期已超出門檻，需要即時處理。',
        }}
      />, 
    )

    expect(screen.getByText('項目風險預警')).toBeTruthy()
    expect(screen.getByText('預算和工期已超出門檻，需要即時處理。')).toBeTruthy()

    const elapsed = performance.now() - startedAt
    expect(elapsed).toBeLessThan(5000)
  })
})
