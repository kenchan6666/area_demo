import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'

import { FloorPlanCanvas } from '../../../../src/features/floor-plan/components/FloorPlanCanvas'

describe('FloorPlanCanvas', () => {
  it('calculates area from drag interactions', () => {
    render(<FloorPlanCanvas baselineArea={1000} />)

    const surface = screen.getByTestId('floor-plan-draw-surface')
    Object.defineProperty(surface, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 320, height: 200 }),
    })

    fireEvent.pointerDown(surface, { clientX: 10, clientY: 10 })
    fireEvent.pointerMove(surface, { clientX: 60, clientY: 30 })
    fireEvent.pointerUp(surface)

    expect(screen.getByTestId('floor-plan-area').textContent).toContain('1000')
  })

  it('shows deviation warning when threshold exceeds +/-5%', () => {
    render(<FloorPlanCanvas baselineArea={500} />)

    const surface = screen.getByTestId('floor-plan-draw-surface')
    Object.defineProperty(surface, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 320, height: 200 }),
    })

    fireEvent.pointerDown(surface, { clientX: 10, clientY: 10 })
    fireEvent.pointerMove(surface, { clientX: 80, clientY: 50 })
    fireEvent.pointerUp(surface)

    expect(screen.getByTestId('floor-plan-deviation-warning')).toBeTruthy()
  })
})
