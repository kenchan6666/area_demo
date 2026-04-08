import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './areaCalculation.css'
import type { AnalyzeResponse, AnalyzeRoom, AnalyzeUnit, PostfixPolygonMeta, VectorRegion } from '../../types/domain'

type OverlayMode = 'segmentation' | 'boundary' | 'vector'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
const ROOM_COLORS = ['#ff6464', '#64c8ff', '#64ff96', '#ffc864', '#c864ff', '#ffff64', '#64ffff', '#ff96c8']
const LATEST_ANALYSIS_KEY = 'latest-analysis-result'
const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'

const UNIT_LABELS: Record<AnalyzeUnit, string> = {
  sqft: 'sq ft',
  ping: '坪',
  m2: 'm²',
}

const UNIT_FULL_LABELS: Record<AnalyzeUnit, string> = {
  sqft: '平方呎 (sq ft)',
  ping: '坪',
  m2: '平方米 (m²)',
}

function toDataUrl(base64?: string): string | null {
  if (!base64) {
    return null
  }
  return `data:image/png;base64,${base64}`
}

function formatArea(value: number): string {
  if (!Number.isFinite(value)) {
    return '0.00'
  }
  return value.toFixed(2)
}

function resolvePostfixMeta(result: AnalyzeResponse | null): PostfixPolygonMeta | null {
  if (!result) {
    return null
  }
  if (result.postfix_polygon_meta) {
    return result.postfix_polygon_meta
  }
  if (result.closed_wall_mask_meta) {
    return {
      applied: true,
      source: 'legacy_closed_wall_mask',
    }
  }
  return null
}

export function AreaCalculationPage() {
  const navigate = useNavigate()
  const { runtimeState } = useUiStore()
  const locale = runtimeState.locale
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [originalImageBase64, setOriginalImageBase64] = useState<string | null>(null)
  const [totalArea, setTotalArea] = useState<string>('')
  const [unit, setUnit] = useState<AnalyzeUnit>('sqft')
  const [closeDoors, setCloseDoors] = useState<boolean>(true)
  const [doorAssignmentMode, setDoorAssignmentMode] = useState<'seed' | 'bridge'>('seed')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AnalyzeResponse | null>(null)
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('segmentation')
  const [selectedRoomIndex, setSelectedRoomIndex] = useState<number | null>(null)
  const imageStageRef = useRef<HTMLDivElement>(null)

  const currentOverlayUrl = useMemo(() => {
    if (!result) {
      return null
    }
    if (overlayMode === 'segmentation') {
      return toDataUrl(result.segmentation_mask_base64)
    }
    return toDataUrl(result.mask_base64)
  }, [overlayMode, result])

  const hasResult = result?.rooms?.length
  const postfixMeta = useMemo(() => resolvePostfixMeta(result), [result])

  useEffect(() => {
    const cached = localStorage.getItem(LATEST_ANALYSIS_KEY)
    if (!cached) {
      return
    }
    try {
      const parsed = JSON.parse(cached) as AnalyzeResponse
      setResult(parsed)
      setTotalArea(String(parsed.total_area_input ?? ''))
    } catch {
      // ignore invalid cache
    }
  }, [])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const handleFileChange = (nextFile: File | null) => {
    setFile(nextFile)
    setResult(null)
    setError(null)
    setOriginalImageBase64(null)

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }

    if (!nextFile) {
      setPreviewUrl(null)
      return
    }

    setPreviewUrl(URL.createObjectURL(nextFile))
    const reader = new FileReader()
    reader.onload = () => {
      const value = typeof reader.result === 'string' ? reader.result : ''
      const base64 = value.includes(',') ? value.split(',')[1] : value
      setOriginalImageBase64(base64 || null)
    }
    reader.readAsDataURL(nextFile)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!file) {
      setError(resolveMessage('areaCalcUploadPrompt', locale, 'ui'))
      return
    }

    const parsedArea = Number(totalArea)
    if (!Number.isFinite(parsedArea) || parsedArea <= 0) {
      setError(resolveMessage('areaCalcTotalAreaLabel', locale, 'ui'))
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('mode', 'production')
      formData.append('unit', unit)
      formData.append('total_area', String(parsedArea))
      formData.append('close_doors', String(closeDoors))
      formData.append('door_assignment_mode', closeDoors ? doorAssignmentMode : 'seed')

      const response = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        body: formData,
      })
      const payload = (await response.json().catch(() => ({}))) as AnalyzeResponse & { detail?: string }
      if (!response.ok) {
        throw new Error(payload.detail ?? `分析失败：HTTP ${response.status}`)
      }

      const payloadWithOriginal: AnalyzeResponse = {
        ...payload,
        original_image_base64: originalImageBase64 ?? payload.original_image_base64,
      }
      setOverlayMode('segmentation')
      setResult(payloadWithOriginal)
      localStorage.setItem(LATEST_ANALYSIS_KEY, JSON.stringify(payloadWithOriginal))
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : '分析失败，请稍后再试'
      setError(message)
      setResult(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleExport = useCallback(async (fmt: 'json' | 'csv') => {
    if (!result?.analysis_id) return
    setIsExporting(true)
    try {
      const url = `${API_BASE}/api/export/${result.analysis_id}?fmt=${fmt}`
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Export failed: HTTP ${res.status}`)
      const blob = await res.blob()
      const ext = fmt === 'csv' ? 'csv' : 'json'
      const filename = `analysis_${result.analysis_id.slice(0, 8)}.${ext}`
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = filename
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (e) {
      const msg = e instanceof Error ? e.message : '导出失败'
      setError(msg)
    } finally {
      setIsExporting(false)
    }
  }, [result])

  const handleRoomSelect = useCallback((roomIndex: number) => {
    setSelectedRoomIndex(prev => prev === roomIndex ? null : roomIndex)
  }, [])

  const handleGoBudget = () => {
    if (!result) {
      return
    }
    localStorage.setItem(ACTIVE_ANALYSIS_KEY, JSON.stringify(result))
    navigate('/budget', { state: { analysis: result } })
  }

  const computedTotalSqft = result?.total_area_sqft ?? 0
  const computedTotalPing = result?.total_area_ping ?? 0
  const displayedTotalInput = result?.total_area_input ?? (Number(totalArea) || 0)
  const originalImageUrl = useMemo(() => toDataUrl(result?.original_image_base64), [result])
  const baseImageUrl = previewUrl ?? originalImageUrl

  return (
    <section className="area-calculation-page">
      <article className="portal-card area-calc-controls">
        <h2>{resolveMessage('areaCalcTitle', locale, 'ui')}</h2>
        <p>{resolveMessage('areaCalcIntro', locale, 'ui')}</p>
        <form className="area-calc-form" onSubmit={handleSubmit}>
          <label className="area-calc-field">
            <span>{resolveMessage('areaCalcTotalAreaLabel', locale, 'ui')} ({UNIT_FULL_LABELS[unit]})</span>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={totalArea}
                onChange={(event) => setTotalArea(event.target.value)}
                required
                placeholder={unit === 'sqft' ? resolveMessage('areaCalcPlaceholder', locale, 'ui') : unit === 'ping' ? '例如 50' : '例如 140'}
                style={{ flex: '2 1 0', minWidth: 0 }}
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as AnalyzeUnit)}
                style={{ flex: '1 1 0', minWidth: 0, padding: '4px 6px', borderRadius: '4px', border: '1px solid #555', background: 'inherit', color: 'inherit', cursor: 'pointer' }}
              >
                {(Object.keys(UNIT_LABELS) as AnalyzeUnit[]).map((u) => (
                  <option key={u} value={u}>{UNIT_LABELS[u]}</option>
                ))}
              </select>
            </div>
          </label>
          <label className="area-calc-field area-calc-upload">
            <span>{resolveMessage('areaCalcFileLabel', locale, 'ui')}</span>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
              onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
            />
          </label>
          <label className="area-calc-field">
            <span>关门策略</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={closeDoors} onChange={(event) => setCloseDoors(event.target.checked)} />
                <span>{closeDoors ? '启用关门' : '关闭（不处理门）'}</span>
              </div>
              {closeDoors && (
                <div style={{ display: 'flex', gap: '8px', marginLeft: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setDoorAssignmentMode('seed')}
                    style={{
                      padding: '3px 10px',
                      fontSize: '12px',
                      borderRadius: '4px',
                      border: '1px solid',
                      cursor: 'pointer',
                      background: doorAssignmentMode === 'seed' ? '#3b82f6' : 'transparent',
                      color: doorAssignmentMode === 'seed' ? '#fff' : 'inherit',
                      borderColor: doorAssignmentMode === 'seed' ? '#3b82f6' : '#888',
                    }}
                  >
                    种子模式
                  </button>
                  <button
                    type="button"
                    onClick={() => setDoorAssignmentMode('bridge')}
                    style={{
                      padding: '3px 10px',
                      fontSize: '12px',
                      borderRadius: '4px',
                      border: '1px solid',
                      cursor: 'pointer',
                      background: doorAssignmentMode === 'bridge' ? '#10b981' : 'transparent',
                      color: doorAssignmentMode === 'bridge' ? '#fff' : 'inherit',
                      borderColor: doorAssignmentMode === 'bridge' ? '#10b981' : '#888',
                    }}
                  >
                    桥接模式
                  </button>
                </div>
              )}
            </div>
          </label>
          <button className="budget-cta area-calc-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? resolveMessage('areaCalcAnalyzing', locale, 'ui') : resolveMessage('areaCalcStartAnalysis', locale, 'ui')}
          </button>
          <button
            type="button"
            className="budget-cta area-calc-submit"
            onClick={handleGoBudget}
            disabled={!result || isSubmitting}
          >
            {resolveMessage('areaCalcGenerateQuote', locale, 'ui')}
          </button>
        </form>
        {error ? <p className="area-calc-error">{error}</p> : null}
      </article>

      <div className="area-calc-grid">
        <div className="area-calc-left">
          <article className="portal-card area-image-card">
            <h3>{resolveMessage('areaCalcOriginalImageTitle', locale, 'ui')}</h3>
            <div className="area-image-stage">
              {previewUrl ? (
                <img src={previewUrl} alt="原始平面图" className="area-image-base" />
              ) : originalImageUrl ? (
                <img src={originalImageUrl} alt="已保存原图" className="area-image-base" />
              ) : (
                <p>{result ? resolveMessage('areaCalcNoOriginalImage', locale, 'ui') : resolveMessage('areaCalcUploadPrompt', locale, 'ui')}</p>
              )}
            </div>
          </article>

          <article className="portal-card area-image-card">
            <div className="area-card-title-row">
              <h3>{resolveMessage('areaCalcProcessedImageTitle', locale, 'ui')}</h3>
              {isSubmitting ? (
                <div className="area-inline-loading" aria-label="分析处理中">
                  <div className="area-inline-loading-bar" />
                </div>
              ) : null}
              <div className="segmented">
                <button
                  type="button"
                  className={overlayMode === 'segmentation' ? 'active' : ''}
                  onClick={() => setOverlayMode('segmentation')}
                >
                  {resolveMessage('areaCalcSegmentationMode', locale, 'ui')}
                </button>
                <button
                  type="button"
                  className={overlayMode === 'boundary' ? 'active' : ''}
                  onClick={() => setOverlayMode('boundary')}
                >
                  {resolveMessage('areaCalcBoundaryMode', locale, 'ui')}
                </button>
                {result?.rooms?.some(r => r.vector_region) && (
                  <button
                    type="button"
                    className={overlayMode === 'vector' ? 'active' : ''}
                    onClick={() => setOverlayMode('vector')}
                  >
                    矢量边界
                  </button>
                )}
              </div>
            </div>
            <div className="area-image-stage" ref={imageStageRef} style={{ position: 'relative' }}>
              {baseImageUrl ? (
                <>
                  <img src={baseImageUrl} alt="平面图底图" className="area-image-base" />
                  {overlayMode !== 'vector' && currentOverlayUrl
                    ? <img src={currentOverlayUrl} alt="分割覆盖图" className="area-image-overlay" />
                    : null}
                  {overlayMode === 'vector' && result?.rooms && (
                    <VectorOverlay
                      rooms={result.rooms}
                      selectedRoomIndex={selectedRoomIndex}
                      onRoomClick={handleRoomSelect}
                      imageWidth={result.image_width}
                      imageHeight={result.image_height}
                    />
                  )}
                </>
              ) : (
                <p>{resolveMessage('areaCalcResultHint', locale, 'ui')}</p>
              )}
            </div>
          </article>
        </div>

        <aside className="portal-card area-calc-result">
          <h3>分析结果</h3>
          {result ? (
            <>
              <p className="area-result-id">Analysis ID: {result.analysis_id}</p>
              <ul className="area-room-list">
                {result.rooms.map((room, index) => {
                  const roomIdx = room.room_index ?? index
                  const isSelected = selectedRoomIndex === roomIdx
                  return (
                  <li
                    key={`${room.name}-${index}`}
                    className={`area-room-item${isSelected ? ' area-room-item--selected' : ''}`}
                    onClick={() => handleRoomSelect(roomIdx)}
                    style={{ cursor: 'pointer' }}
                  >
                    <span
                      className="area-room-dot"
                      style={{ backgroundColor: ROOM_COLORS[roomIdx % ROOM_COLORS.length] }}
                    />
                    <div className="area-room-meta">
                      <strong>{room.name}</strong>
                      <span>比例分配：{formatArea((room.area_ratio ?? 0) * 100)}%</span>
                      {room.vector_region && <span className="area-tag" style={{ fontSize: '10px', padding: '1px 4px' }}>矢量</span>}
                    </div>
                    <div className="area-room-values">
                      <strong>{formatArea(room.area_sqft)} sq ft</strong>
                      <span>{formatArea(room.area_ping)} 坪</span>
                    </div>
                  </li>
                  )
                })}
              </ul>

              {/* Phase 9: selected room wall detail panel */}
              {selectedRoomIndex !== null && (() => {
                const sel = result.rooms.find(r => (r.room_index ?? result.rooms.indexOf(r)) === selectedRoomIndex)
                if (!sel) return null
                const color = ROOM_COLORS[selectedRoomIndex % ROOM_COLORS.length]
                return <RoomWallDetail room={sel} color={color} />
              })()}

              <div className="area-total-row">
                <span>总面积（输入）</span>
                <strong>{formatArea(displayedTotalInput)} {UNIT_FULL_LABELS[unit]}</strong>
              </div>
              <div className="area-total-row">
                <span>计算总面积</span>
                <strong>
                  {formatArea(computedTotalSqft)} sq ft / {formatArea(computedTotalPing)} 坪
                </strong>
              </div>

              {result.ocr_detected_labels?.length ? (
                <div className="area-ocr-tags">
                  <p>OCR 标签</p>
                  <div className="area-tag-wrap">
                    {result.ocr_detected_labels.map((label, index) => (
                      <span key={`${label}-${index}`} className="area-tag">
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {result.message ? <p className="area-result-note">{result.message}</p> : null}
              {postfixMeta ? (
                <p className="area-result-note">
                  关门策略：{postfixMeta.strategy ?? postfixMeta.source ?? 'unknown'}
                  {postfixMeta.changed_polygons != null ? `（修复房间数 ${postfixMeta.changed_polygons}）` : ''}
                </p>
              ) : null}
              {result.door_closure_meta ? (
                <p className="area-result-note">
                  关门开关：{result.door_closure_meta.enabled ? '启用' : '关闭'}
                  {result.door_closure_meta.bridged_count != null ? `，桥接动作数 ${result.door_closure_meta.bridged_count}` : ''}
                  {(result.door_closure_meta.yolo_detected_doors ?? result.door_closure_meta.door_symbol_count) != null
                    ? `，YOLO门数 ${result.door_closure_meta.yolo_detected_doors ?? result.door_closure_meta.door_symbol_count}`
                    : ''}
                  {result.door_closure_meta.effective_closed_openings != null
                    ? `，有效关门数 ${result.door_closure_meta.effective_closed_openings}`
                    : ''}
                </p>
              ) : null}
              {result.analysis_id && (
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                  <button
                    type="button"
                    className="budget-cta"
                    style={{ flex: 1, fontSize: '13px', padding: '6px 10px' }}
                    disabled={isExporting}
                    onClick={() => handleExport('json')}
                  >
                    {isExporting ? '导出中...' : '↓ JSON'}
                  </button>
                  <button
                    type="button"
                    className="budget-cta"
                    style={{ flex: 1, fontSize: '13px', padding: '6px 10px' }}
                    disabled={isExporting}
                    onClick={() => handleExport('csv')}
                  >
                    {isExporting ? '导出中...' : '↓ CSV'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="area-empty">暂无结果。上传图纸并点击“开始分析”后会显示房间列表。</p>
          )}
          {hasResult ? null : <p className="area-result-note">请先上传图纸并填写总面积（尺）后开始分析。</p>}
        </aside>
      </div>
    </section>
  )
}

// ─── Phase 9 – Room Wall Detail Panel ─────────────────────────────────────
// Draws directly from measurements.wall_segments (actual pixel coords),
// so all wall labels are always shown regardless of simplified outline.
function RoomWallDetail({ room, color }: { room: AnalyzeRoom; color: string }) {
  const vr = room.vector_region
  const measurements = room.measurements
  const wallSegs = measurements?.wall_segments ?? []

  // Need at least an outline to draw
  if (!vr?.coordinates?.length && wallSegs.length === 0) return null

  // Collect all coordinates (outline + wall segments) for viewBox
  const allPts: [number, number][] = []
  if (vr?.coordinates) {
    for (const c of vr.coordinates) allPts.push([c[0], c[1]])
  }
  for (const s of wallSegs) {
    allPts.push([s.coords_start[0], s.coords_start[1]])
    allPts.push([s.coords_end[0], s.coords_end[1]])
  }
  if (allPts.length === 0) return null

  const xs = allPts.map(([x]) => x)
  const ys = allPts.map(([, y]) => y)
  const minX = Math.min(...xs), maxX = Math.max(...xs)
  const minY = Math.min(...ys), maxY = Math.max(...ys)
  const w = maxX - minX || 1
  const h = maxY - minY || 1
  const pad = Math.max(w, h) * 0.14
  const vbX = minX - pad, vbY = minY - pad
  const vbW = w + pad * 2, vbH = h + pad * 2

  // Filter out noise: only show segments longer than 5% of the longest wall
  // (short segments are artifacts from polygon smoothing, not real walls)
  const maxSegLen = wallSegs.length > 0 ? Math.max(...wallSegs.map(s => s.length_real)) : 0
  const minShowLen = maxSegLen * 0.05
  const displaySegs = wallSegs.filter(s => s.length_real >= minShowLen)

  const outlineCoords = vr?.coordinates?.slice(0, -1) ?? []
  const outlinePoints = outlineCoords.map(([x, y]) => `${x},${y}`).join(' ')
  const strokeW = Math.max(w, h) * 0.012
  const fontSize = Math.max(w, h) * 0.06

  return (
    <div style={{ marginTop: '12px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '10px' }}>
      <p style={{ fontSize: '12px', opacity: 0.65, marginBottom: '6px' }}>
        {room.name} 墙段示意图
      </p>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        style={{ width: '100%', maxHeight: '200px', display: 'block' }}
      >
        {/* Outline fill */}
        {outlinePoints && (
          <polygon
            points={outlinePoints}
            fill={color} fillOpacity={0.12}
            stroke={color} strokeWidth={strokeW}
          />
        )}
        {/* Draw each wall segment with its length label (noise-filtered) */}
        {displaySegs.map((seg, idx) => {
          const [x0, y0] = seg.coords_start
          const [x1, y1] = seg.coords_end
          const mx = (x0 + x1) / 2
          const my = (y0 + y1) / 2
          const isShared = seg.is_shared
          const label = seg.length_real.toFixed(1)
          // Offset label perpendicular to edge so it doesn't overlap the line
          const dx = x1 - x0, dy = y1 - y0
          const len = Math.sqrt(dx * dx + dy * dy) || 1
          // Perpendicular unit normal, biased outward (away from centroid of outline)
          const nx = -dy / len, ny = dx / len
          const offset = Math.max(w, h) * 0.05
          const lx = mx + nx * offset
          const ly = my + ny * offset
          return (
            <g key={idx}>
              {isShared && (
                <line
                  x1={x0} y1={y0} x2={x1} y2={y1}
                  stroke="#f59e0b"
                  strokeWidth={strokeW * 1.5}
                  strokeDasharray={`${strokeW * 3} ${strokeW * 2}`}
                  strokeOpacity={0.85}
                />
              )}
              <text
                x={lx} y={ly}
                textAnchor="middle" dominantBaseline="central"
                fontSize={fontSize}
                fill={isShared ? '#f59e0b' : '#e5e7eb'}
                stroke="#000" strokeWidth={fontSize * 0.18}
                paintOrder="stroke"
                style={{ fontWeight: 600 }}
              >
                {label}
              </text>
            </g>
          )
        })}
      </svg>
      {wallSegs.some(s => s.is_shared) && (
        <p style={{ fontSize: '10px', color: '#f59e0b', marginTop: '4px' }}>
          橙色虚线 = 与邻房共享墙段
        </p>
      )}
      {measurements?.area_real != null && (
        <p style={{ fontSize: '11px', opacity: 0.7, marginTop: '2px' }}>
          面积 {measurements.area_real.toFixed(2)} {measurements.area_unit ?? ''}
          {'  ·  '}{displaySegs.length} 段墙
        </p>
      )}
    </div>
  )
}

// ─── Phase 6 – Vector Overlay Component (FR-002, FR-004) ──────────────────
// viewBox MUST span the full image pixel dimensions so polygon coordinates
// (which are in image pixel space) align exactly with the displayed image.
function VectorOverlay({
  rooms,
  selectedRoomIndex,
  onRoomClick,
  imageWidth,
  imageHeight,
}: {
  rooms: AnalyzeRoom[]
  selectedRoomIndex: number | null
  onRoomClick: (idx: number) => void
  imageWidth?: number | null
  imageHeight?: number | null
}) {
  const roomsWithVector = rooms.filter(r => r.vector_region?.coordinates?.length)
  if (!roomsWithVector.length) return null

  // Use full image dimensions for viewBox so polygon coords align with image pixels.
  // Fall back to computing from polygon extents if image dims aren't available.
  let viewBox: string
  let refH = 1
  if (imageWidth && imageHeight && imageWidth > 0 && imageHeight > 0) {
    viewBox = `0 0 ${imageWidth} ${imageHeight}`
    refH = imageHeight
  } else {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const room of roomsWithVector) {
      for (const [x, y] of room.vector_region!.coordinates) {
        if (x < minX) minX = x
        if (y < minY) minY = y
        if (x > maxX) maxX = x
        if (y > maxY) maxY = y
      }
    }
    const padX = (maxX - minX) * 0.03
    const padY = (maxY - minY) * 0.03
    viewBox = `${minX - padX} ${minY - padY} ${maxX - minX + padX * 2} ${maxY - minY + padY * 2}`
    refH = maxY - minY
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="area-image-overlay area-vector-overlay"
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      {roomsWithVector.map((room) => {
        const roomIdx = room.room_index ?? rooms.indexOf(room)
        const isSelected = selectedRoomIndex === roomIdx
        const coords = room.vector_region!.coordinates
        const points = coords.map(([x, y]) => `${x},${y}`).join(' ')
        const color = ROOM_COLORS[roomIdx % ROOM_COLORS.length]
        const inner = coords.slice(0, -1)
        const cx = inner.reduce((s, [x]) => s + x, 0) / (inner.length || 1)
        const cy = inner.reduce((s, [, y]) => s + y, 0) / (inner.length || 1)
        const labelSize = refH * 0.030
        return (
          <g key={roomIdx} style={{ pointerEvents: 'all' }}>
            <polygon
              points={points}
              fill={isSelected ? color : 'transparent'}
              fillOpacity={isSelected ? 0.30 : 0}
              stroke={color}
              strokeWidth={isSelected ? 2 : 1.2}
              strokeOpacity={isSelected ? 1 : 0.80}
              style={{ cursor: 'pointer' }}
              onClick={() => onRoomClick(roomIdx)}
            />
            {isSelected && (
              <text
                x={cx} y={cy}
                textAnchor="middle" dominantBaseline="central"
                fontSize={labelSize}
                fill="#fff"
                stroke="#000" strokeWidth={labelSize * 0.12}
                paintOrder="stroke"
                style={{ pointerEvents: 'none', fontWeight: 700 }}
              >
                {room.name}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
