import { useMemo, useState } from 'react'

type Point = {
  x: number
  y: number
}

type FloorPlanCanvasProps = {
  baselineArea?: number
}

const DEFAULT_BASELINE_AREA = 100

function calculateDeviationPercent(area: number, baselineArea: number) {
  if (baselineArea <= 0) {
    return 0
  }

  return ((area - baselineArea) / baselineArea) * 100
}

export function FloorPlanCanvas({ baselineArea = DEFAULT_BASELINE_AREA }: FloorPlanCanvasProps) {
  const [start, setStart] = useState<Point | null>(null)
  const [end, setEnd] = useState<Point | null>(null)
  const [dragging, setDragging] = useState(false)

  const width = useMemo(() => {
    if (!start || !end) {
      return 0
    }

    return Math.abs(end.x - start.x)
  }, [end, start])

  const height = useMemo(() => {
    if (!start || !end) {
      return 0
    }

    return Math.abs(end.y - start.y)
  }, [end, start])

  const area = width * height
  const deviationPercent = calculateDeviationPercent(area, baselineArea)
  const showWarning = Math.abs(deviationPercent) >= 5

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const point = {
      x: Math.round(event.clientX - rect.left),
      y: Math.round(event.clientY - rect.top),
    }

    setStart(point)
    setEnd(point)
    setDragging(true)
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || !start) {
      return
    }

    const rect = event.currentTarget.getBoundingClientRect()
    setEnd({
      x: Math.round(event.clientX - rect.left),
      y: Math.round(event.clientY - rect.top),
    })
  }

  function onPointerUp() {
    setDragging(false)
  }

  return (
    <section className="portal-card" data-testid="floor-plan-canvas">
      <h3>Floor Plan Canvas</h3>
      <p>Drag to draw and estimate area against baseline.</p>
      <div
        data-testid="floor-plan-draw-surface"
        style={{
          width: 320,
          height: 200,
          border: '1px solid var(--portal-color-border)',
          position: 'relative',
          touchAction: 'none',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {start && end ? (
          <div
            data-testid="floor-plan-selection"
            style={{
              position: 'absolute',
              left: Math.min(start.x, end.x),
              top: Math.min(start.y, end.y),
              width,
              height,
              border: '2px solid var(--portal-color-primary)',
              background: 'rgba(0, 0, 0, 0.08)',
            }}
          />
        ) : null}
      </div>
      <p data-testid="floor-plan-area">Area: {area.toFixed(0)} sq px</p>
      <p data-testid="floor-plan-deviation">Deviation: {deviationPercent.toFixed(1)}%</p>
      {showWarning ? (
        <p data-testid="floor-plan-deviation-warning">Deviation warning exceeds +/-5% threshold.</p>
      ) : null}
    </section>
  )
}
