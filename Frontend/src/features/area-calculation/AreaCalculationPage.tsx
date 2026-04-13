import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { useAuthStore } from '../../app/authStore'
import { syncAreaRecord } from '../../services/authClient'
import { resolveMessage } from '../../i18n/messages'
import './areaCalculation.css'
import type { AnalyzeResponse, AnalyzeRoom, AnalyzeUnit, PostfixPolygonMeta } from '../../types/domain'

type OverlayMode = 'segmentation' | 'vector'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
const ROOM_COLORS = ['#ff6464', '#64c8ff', '#64ff96', '#ffc864', '#c864ff', '#ffff64', '#64ffff', '#ff96c8']
const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'
// Per-project key helpers — scoped so each project has its own analysis / editor state
function latestAnalysisKey(pid: string) { return `latest-analysis-result-${pid}` }
function editorStateKey(pid: string)   { return `area-editor-state-${pid}` }
function editDraftsKey(pid: string)    { return `area-edit-drafts-${pid}` }
// Separate keys for large base64 image data — stored independently to avoid quota errors
function origImgKey(pid: string) { return `latest-analysis-result-${pid}:orig` }
function segMaskKey(pid: string) { return `latest-analysis-result-${pid}:seg` }

/**
 * Save analysis result to localStorage.
 * Structural data (rooms, metadata) is saved to the main key — always small.
 * Large base64 images are saved to separate keys — failure is silently ignored.
 */
function saveAnalysisToStorage(pid: string, result: AnalyzeResponse) {
  // Strip large image fields from the structural save
  const stripped = { ...result, original_image_base64: null, segmentation_mask_base64: null, mask_base64: null }
  try { localStorage.setItem(latestAnalysisKey(pid), JSON.stringify(stripped)) } catch { /* ignore */ }
  // Images are non-critical — save separately, ignore if too large
  if (result.original_image_base64) {
    try { localStorage.setItem(origImgKey(pid), result.original_image_base64) } catch { /* ignore */ }
  }
  if (result.segmentation_mask_base64) {
    try { localStorage.setItem(segMaskKey(pid), result.segmentation_mask_base64) } catch { /* ignore */ }
  }
}

/**
 * Load analysis result from localStorage, re-merging image data from separate keys.
 */
function loadAnalysisFromStorage(pid: string): AnalyzeResponse | null {
  const raw = localStorage.getItem(latestAnalysisKey(pid))
  if (!raw) return null
  try {
    const base = JSON.parse(raw) as AnalyzeResponse
    const orig = localStorage.getItem(origImgKey(pid))
    const seg = localStorage.getItem(segMaskKey(pid))
    return {
      ...base,
      original_image_base64: orig ?? base.original_image_base64 ?? null,
      segmentation_mask_base64: seg ?? base.segmentation_mask_base64 ?? null,
    }
  } catch { return null }
}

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

// ─── T003-T006: Vector Edit Utility Types & Functions ──────────────────────

/** Represents an in-progress edit of a room's vector boundary (session-only). */
type EditDraft = {
  coordinates: [number, number][]       // Current edited coords (first ≠ last)
  originalCoordinates: [number, number][] // Snapshot for discard
  isValid: boolean                       // No self-intersection
  snapChanged: boolean                   // Whether snap altered coords
}

/** T003: Shoelace formula polygon area (signed; use Math.abs). */
function polygonArea(coords: [number, number][]): number {
  let area = 0
  const n = coords.length
  for (let i = 0; i < n; i++) {
    const [x0, y0] = coords[i]
    const [x1, y1] = coords[(i + 1) % n]
    area += x0 * y1 - x1 * y0
  }
  return Math.abs(area) / 2
}

/** T005: O(n²) self-intersection check for a polygon (skips adjacent edge pairs). */
function hasSelfintersection(coords: [number, number][]): boolean {
  const n = coords.length
  if (n < 4) return false
  const segsIntersect = (
    ax: number, ay: number, bx: number, by: number,
    cx: number, cy: number, dx: number, dy: number,
  ): boolean => {
    const denom = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx)
    if (Math.abs(denom) < 1e-10) return false
    const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / denom
    const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / denom
    return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9
  }
  for (let i = 0; i < n; i++) {
    const [ax, ay] = coords[i], [bx, by] = coords[(i + 1) % n]
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue  // adjacent (wrap-around)
      const [cx, cy] = coords[j], [dx, dy] = coords[(j + 1) % n]
      if (segsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return true
    }
  }
  return false
}

/**
 * T004: Orthogonal snap + collinear merge after pointer-up.
 * - Snaps edges within snapAngleDeg of H/V to exact H/V
 * - Area-change guard: skips snap if Shoelace area changes by > maxAreaChangeFrac
 * - Merges vertices where adjacent edge angle < collinearDeg
 */
function snapAndClean(
  coords: [number, number][],
  snapAngleDeg = 15,
  collinearDeg = 10,
  maxAreaChangeFrac = 0.20,
): { coords: [number, number][]; changed: boolean; isValid: boolean } {
  if (coords.length < 3) return { coords, changed: false, isValid: false }

  const origArea = polygonArea(coords)

  // Step A: snap edges close to H/V
  const snapped: [number, number][] = coords.map(pt => [...pt] as [number, number])
  const n = snapped.length
  for (let i = 0; i < n; i++) {
    const [x0, y0] = snapped[i]
    const [x1, y1] = snapped[(i + 1) % n]
    const dx = x1 - x0, dy = y1 - y0
    const len = Math.sqrt(dx * dx + dy * dy)
    if (len < 1e-6) continue
    const angleDeg = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI)
    const toHoriz = Math.min(angleDeg, 180 - angleDeg)      // deviation from horizontal
    const toVert = Math.abs(90 - toHoriz)                    // deviation from vertical
    if (toHoriz <= snapAngleDeg) {
      // Snap to horizontal: average y of the two endpoints
      const avgY = (y0 + y1) / 2
      snapped[i][1] = avgY
      snapped[(i + 1) % n][1] = avgY
    } else if (toVert <= snapAngleDeg) {
      // Snap to vertical: average x of the two endpoints
      const avgX = (x0 + x1) / 2
      snapped[i][0] = avgX
      snapped[(i + 1) % n][0] = avgX
    }
  }

  // Area-change guard
  const snappedArea = polygonArea(snapped)
  let result = snapped
  let changed = false
  if (origArea > 0 && Math.abs(snappedArea - origArea) / origArea > maxAreaChangeFrac) {
    result = coords  // revert
  } else {
    changed = snapped.some((pt, i) => pt[0] !== coords[i][0] || pt[1] !== coords[i][1])
  }

  // Step B: collinear vertex merging
  const merged: [number, number][] = []
  const m = result.length
  for (let i = 0; i < m; i++) {
    const prev = result[(i - 1 + m) % m]
    const cur = result[i]
    const next = result[(i + 1) % m]
    const v1x = cur[0] - prev[0], v1y = cur[1] - prev[1]
    const v2x = next[0] - cur[0], v2y = next[1] - cur[1]
    const len1 = Math.sqrt(v1x * v1x + v1y * v1y)
    const len2 = Math.sqrt(v2x * v2x + v2y * v2y)
    if (len1 < 1e-6 || len2 < 1e-6) { merged.push(cur); continue }
    const cosA = Math.abs((v1x * v2x + v1y * v2y) / (len1 * len2))
    const angleDeg = Math.acos(Math.min(1, cosA)) * 180 / Math.PI
    if (angleDeg < collinearDeg && merged.length >= 1) {
      // Skip this vertex (collinear with neighbors)
      continue
    }
    merged.push(cur)
  }
  const finalCoords: [number, number][] = merged.length >= 3 ? merged : result

  return {
    coords: finalCoords,
    changed: changed || finalCoords.length !== coords.length,
    isValid: !hasSelfintersection(finalCoords),
  }
}

/**
 * T006: Recompute wall segments from edited coordinates.
 * Uses Shoelace area + existing room area_sqft to derive pixel→unit scale.
 */
function recomputeWallSegments(
  editedCoords: [number, number][],
  room: AnalyzeRoom,
  allRooms: AnalyzeRoom[],
  lengthUnit: import('../../types/domain').AnalyzeUnit,
): import('../../types/domain').WallSegment[] {
  const originalCoords = room.vector_region?.coordinates?.slice(0, -1) as [number, number][] | undefined
  const originalPixelArea = originalCoords ? polygonArea(originalCoords) : 0
  const areaReal = room.measurements?.area_real ?? room.area_sqft
  const pixelToUnit = originalPixelArea > 0 && areaReal > 0
    ? Math.sqrt(areaReal / originalPixelArea)
    : 1

  const segs: import('../../types/domain').WallSegment[] = []
  const n = editedCoords.length
  for (let i = 0; i < n; i++) {
    const start = editedCoords[i]
    const end = editedCoords[(i + 1) % n]
    const dx = end[0] - start[0], dy = end[1] - start[1]
    const pixelLen = Math.sqrt(dx * dx + dy * dy)
    const lengthReal = pixelLen * pixelToUnit

    // Shared wall detection: match against other rooms (3px tolerance)
    const TOL = 3
    let isShared = false, neighborId: string | null = null, neighborName: string | null = null
    for (const other of allRooms) {
      if (other === room) continue
      const otherCoords = other.vector_region?.coordinates?.slice(0, -1) as [number, number][] | undefined
      if (!otherCoords) continue
      const otherN = otherCoords.length
      for (let j = 0; j < otherN; j++) {
        const os = otherCoords[j], oe = otherCoords[(j + 1) % otherN]
        if (
          Math.abs(start[0] - os[0]) <= TOL && Math.abs(start[1] - os[1]) <= TOL &&
          Math.abs(end[0] - oe[0]) <= TOL && Math.abs(end[1] - oe[1]) <= TOL
        ) { isShared = true; neighborId = String(other.room_index ?? ''); neighborName = other.name; break }
        if (
          Math.abs(start[0] - oe[0]) <= TOL && Math.abs(start[1] - oe[1]) <= TOL &&
          Math.abs(end[0] - os[0]) <= TOL && Math.abs(end[1] - os[1]) <= TOL
        ) { isShared = true; neighborId = String(other.room_index ?? ''); neighborName = other.name; break }
      }
      if (isShared) break
    }

    const segId = `e${i}`
    segs.push({
      segment_id: segId,
      length_real: lengthReal,
      length_unit: lengthUnit,
      coords_start: start,
      coords_end: end,
      is_shared: isShared,
      neighbor_room_id: neighborId,
      neighbor_room_name: neighborName,
    })
  }
  return segs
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
  const { runtimeState, bumpProjectReset } = useUiStore()
  const { isAuthenticated } = useAuthStore()
  const locale = runtimeState.locale
  const activeProjectId = runtimeState.activeProjectId
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [originalImageBase64, setOriginalImageBase64] = useState<string | null>(null)
  const [totalArea, setTotalArea] = useState<string>('')
  const [unit, setUnit] = useState<AnalyzeUnit>('sqft')
  const closeDoors = true
  const doorAssignmentMode = 'bridge' as const
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AnalyzeResponse | null>(null)
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('segmentation')
  const [selectedRoomIndex, setSelectedRoomIndex] = useState<number | null>(null)
  // T007: Edit drafts — session-only per-room boundary edit state
  const [editDrafts, setEditDrafts] = useState<Map<number, EditDraft>>(new Map())
  // Once any vector edit is confirmed, switch to SVG-rendered overlays so
  // the segmentation / boundary views reflect the updated polygon shapes.
  const [useSvgOverlay, setUseSvgOverlay] = useState(false)
  // Add-room drawing mode
  const [isAddingRoom, setIsAddingRoom] = useState(false)
  const imageStageRef = useRef<HTMLDivElement>(null)

  const currentOverlayUrl = useMemo(() => {
    if (!result || overlayMode === 'vector') return null
    return toDataUrl(result.segmentation_mask_base64)
  }, [overlayMode, result])

  const hasResult = result?.rooms?.length
  const postfixMeta = useMemo(() => resolvePostfixMeta(result), [result])

  // Restore persisted state whenever activeProjectId changes (covers initial mount + project switch)
  useEffect(() => {
    // Reset all view state before loading new project's data
    setResult(null)
    setTotalArea('')
    setUseSvgOverlay(false)
    setOverlayMode('segmentation')
    setEditDrafts(new Map())
    setSelectedRoomIndex(null)

    // 1. Analysis result (includes confirmed vector edits, added/deleted rooms)
    let parsed = loadAnalysisFromStorage(activeProjectId)
    // Migration: if no per-project key yet, fall back to legacy global key and migrate it
    if (!parsed) {
      const legacy = localStorage.getItem('latest-analysis-result')
      if (legacy) {
        try {
          parsed = JSON.parse(legacy) as AnalyzeResponse
          saveAnalysisToStorage(activeProjectId, parsed)
          localStorage.removeItem('latest-analysis-result')
        } catch { /* ignore */ }
      }
    }
    if (parsed) {
      try {
        setResult(parsed)
        setTotalArea(String(parsed.total_area_input ?? ''))
      } catch { /* ignore */ }
    }

    // 2. Determine overlay mode from saved editor state.
    //    If the stored result has no segmentation mask (because we strip it to save space)
    //    but rooms have vector regions, auto-enable SVG overlay.
    const hasMask = parsed
      ? Boolean(parsed.segmentation_mask_base64 || parsed.mask_base64)
      : false
    const hasVectors = parsed?.rooms?.some(r => r.vector_region) ?? false

    const editorState = localStorage.getItem(editorStateKey(activeProjectId))
    if (editorState) {
      try {
        const { useSvgOverlay: svg, overlayMode: mode } = JSON.parse(editorState)
        // Restore saved useSvgOverlay only when a mask is available; otherwise the
        // absence of a mask forces SVG mode regardless of what was saved.
        if (hasMask && typeof svg === 'boolean') setUseSvgOverlay(svg)
        if (mode === 'segmentation' || mode === 'vector') setOverlayMode(mode)
      } catch { /* ignore */ }
    }
    // Auto-enable SVG overlay when no mask but vector regions exist (covers reload after
    // fresh analysis where large mask data couldn't be persisted due to storage quota).
    if (!hasMask && hasVectors) {
      setUseSvgOverlay(true)
    }

    // 3. Unconfirmed edit drafts (Map serialized as entry array)
    const draftsRaw = localStorage.getItem(editDraftsKey(activeProjectId))
    if (draftsRaw) {
      try {
        const entries = JSON.parse(draftsRaw) as [number, EditDraft][]
        if (Array.isArray(entries) && entries.length > 0) {
          setEditDrafts(new Map(entries))
        }
      } catch { /* ignore */ }
    }
  }, [activeProjectId])

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  // Auto-persist result whenever it changes (covers confirmed edits, add/delete room).
  // Uses saveAnalysisToStorage which strips large base64 images to separate keys
  // so quota errors never propagate to the caller.
  useEffect(() => {
    if (!result) return
    saveAnalysisToStorage(activeProjectId, result)
  }, [result, activeProjectId])

  // Auto-persist overlay display state
  useEffect(() => {
    try {
      localStorage.setItem(editorStateKey(activeProjectId), JSON.stringify({ useSvgOverlay, overlayMode }))
    } catch { /* ignore */ }
  }, [useSvgOverlay, overlayMode, activeProjectId])

  // Auto-persist edit drafts (Map → JSON-serializable entry array)
  useEffect(() => {
    try {
      const entries = Array.from(editDrafts.entries())
      localStorage.setItem(editDraftsKey(activeProjectId), JSON.stringify(entries))
    } catch { /* ignore */ }
  }, [editDrafts, activeProjectId])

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

    // Step 1: Call the backend — any error here clears result and shows an error.
    let payloadWithOriginal: AnalyzeResponse | null = null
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
      payloadWithOriginal = {
        ...payload,
        original_image_base64: originalImageBase64 ?? payload.original_image_base64,
      }
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : resolveMessage('areaCalcAnalysisError', locale, 'ui')
      setError(message)
      setResult(null)
      setIsSubmitting(false)
      return
    }

    // Step 2: Update React state immediately — this must not be inside the localStorage
    // try block so that a QuotaExceededError never causes setResult(null).
    setOverlayMode('segmentation')
    setUseSvgOverlay(false)
    setEditDrafts(new Map())
    setSelectedRoomIndex(null)
    setResult(payloadWithOriginal)

    // Step 3: Persist — non-critical, failures are silently swallowed.
    localStorage.removeItem(editorStateKey(activeProjectId))
    localStorage.removeItem(editDraftsKey(activeProjectId))
    saveAnalysisToStorage(activeProjectId, payloadWithOriginal)
    // Downstream steps must be re-done when a new floorplan is analyzed
    localStorage.removeItem(`active-budget-analysis-${activeProjectId}`)
    localStorage.removeItem(`selection-to-budget-payload-${activeProjectId}`)
    localStorage.removeItem(`budget-quote-saved-${activeProjectId}`)
    localStorage.removeItem('renovation-selection-draft')
    localStorage.removeItem(`progress-timeline-${activeProjectId}`)
    localStorage.removeItem(`progress-completion-${activeProjectId}`)
    // Signal progress-tracking hook to reset in-memory state even if it is currently mounted
    bumpProjectReset(activeProjectId)

    setIsSubmitting(false)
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
      const msg = e instanceof Error ? e.message : resolveMessage('areaCalcExportFailed', locale, 'ui')
      setError(msg)
    } finally {
      setIsExporting(false)
    }
  }, [result])

  const handleRoomSelect = useCallback((roomIndex: number) => {
    setSelectedRoomIndex(prev => prev === roomIndex ? null : roomIndex)
  }, [])

  // T015: Confirm edit — write draft back to result state, then persist to backend
  const handleConfirmEdit = useCallback(async (roomIdx: number) => {
    const draft = editDrafts.get(roomIdx)
    if (!draft || !draft.isValid || !result) return

    const newCoords: [number, number][] = [...draft.coordinates]
    const closed: [number, number][] = [...newCoords, newCoords[0]]
    const targetRoom = result.rooms.find(r => (r.room_index ?? result.rooms.indexOf(r)) === roomIdx)
    const newSegs = targetRoom ? recomputeWallSegments(newCoords, targetRoom, result.rooms, unit) : []
    const newVectorRegion = { type: 'polygon' as const, coordinates: closed }
    const newMeasurements = targetRoom?.measurements
      ? { ...targetRoom.measurements, wall_segments: newSegs }
      : { wall_segments: newSegs }

    setResult(prev => {
      if (!prev) return prev
      const rooms = prev.rooms.map(room => {
        const idx = room.room_index ?? prev.rooms.indexOf(room)
        if (idx !== roomIdx) return room
        return { ...room, vector_region: newVectorRegion, measurements: newMeasurements }
      })
      return { ...prev, rooms }
    })
    setEditDrafts(prev => { const m = new Map(prev); m.delete(roomIdx); return m })
    setUseSvgOverlay(true)       // switch processed-image overlay to SVG from now on
    setOverlayMode('segmentation') // auto-switch to segmentation view so user sees the updated shape

    // Persist vector edit to backend JSON file
    if (result.analysis_id) {
      try {
        await fetch(`${API_BASE}/api/analysis/${result.analysis_id}/vector`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            room_index: roomIdx,
            vector_region: newVectorRegion,
            measurements: newMeasurements,
          }),
        })
      } catch {
        // Non-critical: local state is already updated
      }
    }

    // Sync updated rooms to MongoDB so history restore reflects edits
    if (result.analysis_id && isAuthenticated) {
      const updatedRooms = result.rooms.map(room => {
        const idx = room.room_index ?? result.rooms.indexOf(room)
        if (idx !== roomIdx) return room
        return { ...room, vector_region: newVectorRegion, measurements: newMeasurements }
      })
      syncAreaRecord(
        result.analysis_id,
        updatedRooms,
        result.total_area_sqft,
        result.total_area_ping,
      ).catch(() => {/* non-critical */})
    }
  }, [editDrafts, result, unit, isAuthenticated])

  // T016: Discard edit — remove draft, revert to original
  const handleDiscardEdit = useCallback((roomIdx: number) => {
    setEditDrafts(prev => { const m = new Map(prev); m.delete(roomIdx); return m })
  }, [])

  const handleDraftUpdate = useCallback((roomIdx: number, draft: EditDraft) => {
    setEditDrafts(prev => new Map(prev).set(roomIdx, draft))
  }, [])

  // Add a new room from drawn coordinates
  const handleRoomAdded = useCallback((coords: [number, number][]) => {
    if (!result || coords.length < 3) return
    const nextIdx = Math.max(0, ...result.rooms.map((r, i) => (r.room_index ?? i) + 1))
    const closed: [number, number][] = [...coords, coords[0]]
    const newRoom: AnalyzeRoom = {
      room_index: nextIdx,
      name: `新房间 ${nextIdx + 1}`,
      area_sqft: 0,
      area_ping: 0,
      area_ratio: 0,
      vector_region: {
        type: 'polygon',
        coordinates: closed,
        simplification_tolerance: 0,
      },
    }
    const updatedRooms = [...result.rooms, newRoom]
    setResult(prev => prev ? { ...prev, rooms: updatedRooms } : prev)
    setUseSvgOverlay(true)
    setIsAddingRoom(false)
    setSelectedRoomIndex(nextIdx)

    // Sync to MongoDB
    if (result.analysis_id && isAuthenticated) {
      syncAreaRecord(
        result.analysis_id,
        updatedRooms,
        result.total_area_sqft,
        result.total_area_ping,
      ).catch(() => {/* non-critical */})
    }
  }, [result, isAuthenticated])

  // Delete a room by its index
  const handleDeleteRoom = useCallback((roomIdx: number) => {
    if (!result) return
    const updatedRooms = result.rooms.filter((r, i) => (r.room_index ?? i) !== roomIdx)
    setResult(prev => prev ? { ...prev, rooms: updatedRooms } : prev)
    setEditDrafts(prev => { const m = new Map(prev); m.delete(roomIdx); return m })
    setSelectedRoomIndex(null)
    setUseSvgOverlay(true)

    // Sync to MongoDB
    if (result.analysis_id && isAuthenticated) {
      syncAreaRecord(
        result.analysis_id,
        updatedRooms,
        result.total_area_sqft,
        result.total_area_ping,
      ).catch(() => {/* non-critical */})
    }
  }, [result, isAuthenticated])

  const handleGoBudget = () => {
    if (!result) {
      return
    }
    localStorage.setItem(`${ACTIVE_ANALYSIS_KEY}-${activeProjectId}`, JSON.stringify(result))
    navigate('/renovation-selection', { state: { analysis: result } })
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
          {/* 原图 */}
          <article className="portal-card area-image-card">
            <h3>{resolveMessage('areaCalcOriginalImageTitle', locale, 'ui')}</h3>
            <div className="area-image-stage">
              {previewUrl ? (
                <img src={previewUrl} alt={resolveMessage('areaCalcOriginalImageAlt', locale, 'ui')} className="area-image-base" />
              ) : originalImageUrl ? (
                <img src={originalImageUrl} alt={resolveMessage('areaCalcSavedImageAlt', locale, 'ui')} className="area-image-base" />
              ) : (
                <p>{result ? resolveMessage('areaCalcNoOriginalImage', locale, 'ui') : resolveMessage('areaCalcUploadPrompt', locale, 'ui')}</p>
              )}
            </div>
          </article>

          {/* 处理后图片 */}
          <article className="portal-card area-image-card">
            <div className="area-card-title-row">
              <h3>{resolveMessage('areaCalcProcessedImageTitle', locale, 'ui')}</h3>
              {isSubmitting ? (
                <div className="area-inline-loading" aria-label={resolveMessage('areaCalcAnalyzingAria', locale, 'ui')}>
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
                {result?.rooms?.some(r => r.vector_region) && (
                  <button
                    type="button"
                    className={overlayMode === 'vector' ? 'active' : ''}
                    onClick={() => setOverlayMode('vector')}
                  >
                    {resolveMessage('areaCalcVectorBoundary', locale, 'ui')}
                  </button>
                )}
              </div>
            </div>
            <div className="area-image-stage" style={{ position: 'relative' }}>
              {baseImageUrl ? (
                <>
                  <img src={baseImageUrl} alt={resolveMessage('areaCalcBaseImageAlt', locale, 'ui')} className="area-image-base" />

                    {/* 分割 overlay（有 base64 mask 时用 PNG，否则用 SVG 版本） */}
                  {overlayMode !== 'vector' && (
                    result?.rooms && useSvgOverlay ? (
                      <SvgRoomOverlay
                        rooms={result.rooms}
                        editDrafts={editDrafts}
                        imageWidth={result.image_width}
                        imageHeight={result.image_height}
                        mode="segmentation"
                        selectedRoomIndex={selectedRoomIndex}
                      />
                    ) : currentOverlayUrl ? (
                      <img src={currentOverlayUrl} alt={resolveMessage('areaCalcOverlayAlt', locale, 'ui')} className="area-image-overlay" />
                    ) : null
                  )}

                  {/* 矢量边界模式：显示可拖动编辑的矢量轮廓 */}
                  {overlayMode === 'vector' && result?.rooms && result.rooms.some(r => r.vector_region) && (
                    <SvgVectorOverlay
                      rooms={result.rooms}
                      selectedRoomIndex={selectedRoomIndex}
                      onRoomClick={handleRoomSelect}
                      editDrafts={editDrafts}
                      onDraftUpdate={handleDraftUpdate}
                      imageWidth={result.image_width}
                      imageHeight={result.image_height}
                      isAddingRoom={isAddingRoom}
                      onRoomAdded={handleRoomAdded}
                      onCancelAdd={() => setIsAddingRoom(false)}
                    />
                  )}

                  {/* 新增房间按钮（矢量模式下，右上角悬浮） */}
                  {overlayMode === 'vector' && result?.rooms && (
                    <div style={{
                      position: 'absolute', top: 8, right: 8, display: 'flex', gap: 6, zIndex: 10,
                    }}>
                      {isAddingRoom ? (
                        <button
                          type="button"
                          onClick={() => setIsAddingRoom(false)}
                          style={{
                            padding: '5px 12px', fontSize: '12px', borderRadius: 5,
                            border: '1px solid #f59e0b', background: 'rgba(0,0,0,0.75)',
                            color: '#f59e0b', cursor: 'pointer', backdropFilter: 'blur(4px)',
                          }}
                        >
                          {resolveMessage('areaCalcCancelDraw', locale, 'ui')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setIsAddingRoom(true); setSelectedRoomIndex(null) }}
                          style={{
                            padding: '5px 12px', fontSize: '12px', borderRadius: 5,
                            border: 'none', background: 'rgba(0,0,0,0.72)',
                            color: '#fff', cursor: 'pointer', backdropFilter: 'blur(4px)',
                          }}
                        >
                          {resolveMessage('areaCalcAddRoom', locale, 'ui')}
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p>{resolveMessage('areaCalcResultHint', locale, 'ui')}</p>
              )}
            </div>
          </article>

          {/* 矢量边界编辑卡片：仅当选中某个有矢量数据的房间时显示，只渲染该房间的轮廓 */}
          {(() => {
            if (selectedRoomIndex === null || !result?.rooms) return null
            const selRoom = result.rooms.find(r => (r.room_index ?? result.rooms.indexOf(r)) === selectedRoomIndex)
            if (!selRoom?.vector_region) return null
            const color = ROOM_COLORS[selectedRoomIndex % ROOM_COLORS.length]
            const draft = editDrafts.get(selectedRoomIndex)
            return (
              <article className="portal-card area-image-card area-vector-panel">
                <div className="area-card-title-row">
                  <h3>{resolveMessage('areaCalcVectorBoundary', locale, 'ui')}</h3>
                  <span style={{ fontSize: '13px', color, fontWeight: 600, marginLeft: 6 }}>
                    {selRoom.name}
                  </span>
                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
                    {draft ? (
                      <>
                        {!draft.isValid && (
                          <span style={{ fontSize: '11px', color: '#ef4444' }}>{resolveMessage('areaCalcInvalidShape', locale, 'ui')}</span>
                        )}
                        <button
                          type="button"
                          disabled={!draft.isValid}
                          onClick={() => handleConfirmEdit(selectedRoomIndex)}
                          style={{
                            padding: '4px 14px', fontSize: '12px', borderRadius: 4,
                            border: 'none', cursor: draft.isValid ? 'pointer' : 'not-allowed',
                            background: draft.isValid ? '#22c55e' : '#555', color: '#fff',
                          }}
                        >{resolveMessage('areaCalcConfirmSave', locale, 'ui')}</button>
                        <button
                          type="button"
                          onClick={() => handleDiscardEdit(selectedRoomIndex)}
                          style={{
                            padding: '4px 14px', fontSize: '12px', borderRadius: 4,
                            border: '1px solid #888', cursor: 'pointer',
                            background: 'transparent', color: 'inherit',
                          }}
                        >{resolveMessage('areaCalcDiscard', locale, 'ui')}</button>
                      </>
                    ) : (
                      <span style={{ fontSize: '11px', color: 'var(--t-500)' }}>
                        {resolveMessage('areaCalcDragHint', locale, 'ui')}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteRoom(selectedRoomIndex)}
                      title={resolveMessage('areaCalcDeleteRoomTitle', locale, 'ui')}
                      style={{
                        marginLeft: 4, padding: '4px 10px', fontSize: '12px',
                        borderRadius: 4, border: '1px solid #ef4444',
                        cursor: 'pointer', background: 'transparent', color: '#ef4444',
                      }}
                    >{resolveMessage('areaCalcDeleteRoom', locale, 'ui')}</button>
                  </div>
                </div>
                {/* 只把选中的单个房间传给 VectorOverlay，令视口缩放到该房间 */}
                <div className="area-image-stage" ref={imageStageRef} style={{ position: 'relative' }}>
                  <SingleRoomVectorPanel
                    room={selRoom}
                    roomIdx={selectedRoomIndex}
                    color={color}
                    draft={draft}
                    onDraftUpdate={handleDraftUpdate}
                  />
                </div>
              </article>
            )
          })()}
        </div>

        <aside className="portal-card area-calc-result">
          <h3>{resolveMessage('areaCalcAnalysisResults', locale, 'ui')}</h3>
          {result && !isAuthenticated && (
            <p style={{ fontSize: '13px', color: 'var(--t-500)', marginBottom: '12px', padding: '8px 12px', background: 'var(--s-subtle)', borderRadius: '8px' }}>
              <a href="/login" style={{ color: 'var(--t-700)', fontWeight: 600 }}>{resolveMessage('areaCalcLoginLink', locale, 'ui')}</a>{resolveMessage('areaCalcLoginPrompt', locale, 'ui')}
            </p>
          )}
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
                      <span>{resolveMessage('areaCalcAreaRatioLabel', locale, 'ui')}{formatArea((room.area_ratio ?? 0) * 100)}%</span>
                      {room.vector_region && <span className="area-tag" style={{ fontSize: '10px', padding: '1px 4px' }}>{resolveMessage('areaCalcVectorTag', locale, 'ui')}</span>}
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
                return <RoomWallDetail room={sel} color={color} locale={locale} />
              })()}

              <div className="area-total-row">
                <span>{resolveMessage('areaCalcTotalAreaInput', locale, 'ui')}</span>
                <strong>{formatArea(displayedTotalInput)} {UNIT_FULL_LABELS[unit]}</strong>
              </div>
              <div className="area-total-row">
                <span>{resolveMessage('areaCalcComputedTotal', locale, 'ui')}</span>
                <strong>
                  {formatArea(computedTotalSqft)} sq ft / {formatArea(computedTotalPing)} 坪
                </strong>
              </div>

              {result.ocr_detected_labels?.length ? (
                <div className="area-ocr-tags">
                  <p>{resolveMessage('areaCalcOcrLabels', locale, 'ui')}</p>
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
                  {resolveMessage('areaCalcDoorStrategyResult', locale, 'ui')}{postfixMeta.strategy ?? postfixMeta.source ?? 'unknown'}
                  {postfixMeta.changed_polygons != null ? resolveMessage('areaCalcDoorFixedRooms', locale, 'ui').replace('{n}', String(postfixMeta.changed_polygons)) : ''}
                </p>
              ) : null}
              {result.door_closure_meta ? (
                <p className="area-result-note">
                  {resolveMessage('areaCalcDoorClosureSwitch', locale, 'ui')}{result.door_closure_meta.enabled ? resolveMessage('areaCalcDoorClosureEnabled', locale, 'ui') : resolveMessage('areaCalcDoorClosureDisabled', locale, 'ui')}
                  {result.door_closure_meta.bridged_count != null ? resolveMessage('areaCalcDoorBridgedCount', locale, 'ui').replace('{n}', String(result.door_closure_meta.bridged_count)) : ''}
                  {(result.door_closure_meta.yolo_detected_doors ?? result.door_closure_meta.door_symbol_count) != null
                    ? resolveMessage('areaCalcDoorYoloCount', locale, 'ui').replace('{n}', String(result.door_closure_meta.yolo_detected_doors ?? result.door_closure_meta.door_symbol_count))
                    : ''}
                  {result.door_closure_meta.effective_closed_openings != null
                    ? resolveMessage('areaCalcDoorEffectiveClosed', locale, 'ui').replace('{n}', String(result.door_closure_meta.effective_closed_openings))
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
                    {isExporting ? resolveMessage('areaCalcExporting', locale, 'ui') : '↓ JSON'}
                  </button>
                  <button
                    type="button"
                    className="budget-cta"
                    style={{ flex: 1, fontSize: '13px', padding: '6px 10px' }}
                    disabled={isExporting}
                    onClick={() => handleExport('csv')}
                  >
                    {isExporting ? resolveMessage('areaCalcExporting', locale, 'ui') : '↓ CSV'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="area-empty">{resolveMessage('areaCalcNoResult', locale, 'ui')}</p>
          )}
          {hasResult ? null : <p className="area-result-note">{resolveMessage('areaCalcStartHint', locale, 'ui')}</p>}
        </aside>
      </div>
    </section>
  )
}

// ─── Phase 9 – Room Wall Detail Panel ─────────────────────────────────────
// Draws directly from measurements.wall_segments (actual pixel coords),
// so all wall labels are always shown regardless of simplified outline.
function RoomWallDetail({ room, color, locale }: { room: AnalyzeRoom; color: string; locale: import('../../types/domain').SupportedLocale }) {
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
        {resolveMessage('areaCalcWallDiagram', locale, 'ui').replace('{name}', room.name)}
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
          {resolveMessage('areaCalcSharedWallNote', locale, 'ui')}
        </p>
      )}
      {measurements?.area_real != null && (
        <p style={{ fontSize: '11px', opacity: 0.7, marginTop: '2px' }}>
          {resolveMessage('areaCalcAreaReal', locale, 'ui')} {measurements.area_real.toFixed(2)} {measurements.area_unit ?? ''}
          {'  ·  '}{displaySegs.length} {resolveMessage('areaCalcWallSegCount', locale, 'ui')}
        </p>
      )}
    </div>
  )
}

// ─── SvgRoomOverlay ───────────────────────────────────────────────────────
// SVG-based replacement for the PNG segmentation / boundary overlay.
// Used once any vector edit is confirmed, so the colors/outlines reflect
// the latest polygon shapes without requiring a new backend analysis.
function SvgRoomOverlay({
  rooms,
  editDrafts,
  imageWidth,
  imageHeight,
  mode,
  selectedRoomIndex,
}: {
  rooms: AnalyzeRoom[]
  editDrafts: Map<number, EditDraft>
  imageWidth?: number | null
  imageHeight?: number | null
  mode: 'segmentation' | 'boundary'
  selectedRoomIndex: number | null
}) {
  const roomsWithVector = rooms.filter(r => r.vector_region?.coordinates?.length)
  if (!roomsWithVector.length) return null

  let vbW = 1, vbH = 1
  if (imageWidth && imageHeight && imageWidth > 0 && imageHeight > 0) {
    vbW = imageWidth; vbH = imageHeight
  } else {
    let maxX = 1, maxY = 1
    for (const room of roomsWithVector) {
      for (const [x, y] of room.vector_region!.coordinates) {
        if (x > maxX) maxX = x; if (y > maxY) maxY = y
      }
    }
    vbW = maxX; vbH = maxY
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${vbW} ${vbH}`}
      preserveAspectRatio="xMidYMid meet"
      className="area-image-overlay"
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      {roomsWithVector.map(room => {
        const roomIdx = room.room_index ?? rooms.indexOf(room)
        const color = ROOM_COLORS[roomIdx % ROOM_COLORS.length]
        const draft = editDrafts.get(roomIdx)
        const rawCoords = draft
          ? draft.coordinates
          : (room.vector_region!.coordinates.slice(0, -1) as [number, number][])
        const pts = rawCoords.map(([x, y]) => `${x},${y}`).join(' ')
        if (mode === 'segmentation') {
          return (
            <polygon
              key={roomIdx}
              points={pts}
              fill={color}
              fillOpacity={0.45}
              stroke={color}
              strokeWidth={1}
              strokeOpacity={0.7}
            />
          )
        }
        // boundary mode — outlines only
        return (
          <polygon
            key={roomIdx}
            points={pts}
            fill="none"
            stroke={color}
            strokeWidth={selectedRoomIndex === roomIdx ? 2.5 : 1.5}
            strokeOpacity={0.9}
          />
        )
      })}
    </svg>
  )
}

// ─── helpers ──────────────────────────────────────────────────────────────
function nearestOnSegment(
  px: number, py: number,
  ax: number, ay: number,
  bx: number, by: number,
): { x: number; y: number; dist: number; t: number } {
  const dx = bx - ax, dy = by - ay
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return { x: ax, y: ay, dist: Math.hypot(px - ax, py - ay), t: 0 }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
  const nx = ax + t * dx, ny = ay + t * dy
  return { x: nx, y: ny, dist: Math.hypot(px - nx, py - ny), t }
}

// ─── SvgVectorOverlay (processed image card) ──────────────────────────────
// • Thin clickable outlines for all rooms; click to select
// • Selected room: drag control points (vertex move)
// • Selected room: click on an edge to insert a new vertex (edge split)
// • isAddingRoom: click-by-click polygon drawing for new room
function SvgVectorOverlay({
  rooms,
  selectedRoomIndex,
  onRoomClick,
  editDrafts,
  onDraftUpdate,
  imageWidth,
  imageHeight,
  isAddingRoom,
  onRoomAdded,
  onCancelAdd,
}: {
  rooms: AnalyzeRoom[]
  selectedRoomIndex: number | null
  onRoomClick: (idx: number) => void
  editDrafts: Map<number, EditDraft>
  onDraftUpdate: (roomIdx: number, draft: EditDraft) => void
  imageWidth?: number | null
  imageHeight?: number | null
  isAddingRoom: boolean
  onRoomAdded: (coords: [number, number][]) => void
  onCancelAdd: () => void
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragState = useRef<{ roomIdx: number; vertexIdx: number; startCoords: [number, number][] } | null>(null)

  // Edge-insert hover state
  const [hoverEdge, setHoverEdge] = useState<{
    roomIdx: number; edgeIdx: number; x: number; y: number
  } | null>(null)

  // Draw-new-room state
  const [drawPts, setDrawPts] = useState<[number, number][]>([])
  const [mouseSvg, setMouseSvg] = useState<[number, number] | null>(null)

  // Reset draw state when mode exits
  useEffect(() => {
    if (!isAddingRoom) { setDrawPts([]); setMouseSvg(null) }
  }, [isAddingRoom])

  const roomsWithVector = rooms.filter(r => r.vector_region?.coordinates?.length)

  let vbW = 1, vbH = 1
  if (imageWidth && imageHeight && imageWidth > 0 && imageHeight > 0) {
    vbW = imageWidth; vbH = imageHeight
  } else {
    let maxX = 1, maxY = 1
    for (const room of roomsWithVector) {
      for (const [x, y] of room.vector_region!.coordinates) {
        if (x > maxX) maxX = x; if (y > maxY) maxY = y
      }
    }
    vbW = maxX; vbH = maxY
  }

  const handleR = Math.max(vbW, vbH) * 0.013
  const EDGE_HIT_DIST = handleR * 1.5    // SVG units for edge hover
  const CLOSE_DIST = handleR * 2.5       // snap-to-close distance

  const clientToSvg = (e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>): [number, number] => {
    const svg = svgRef.current
    if (!svg) return [0, 0]
    const pt = svg.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const svgPt = pt.matrixTransform(svg.getScreenCTM()!.inverse())
    return [svgPt.x, svgPt.y]
  }

  // ── shared pointer-move: vertex drag OR draw preview OR edge hover ──────
  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const [mx, my] = clientToSvg(e)

    // Vertex drag
    if (dragState.current) {
      e.preventDefault()
      const { roomIdx, vertexIdx, startCoords } = dragState.current
      const newCoords: [number, number][] = startCoords.map((pt, i) =>
        i === vertexIdx ? [mx, my] : [...pt] as [number, number]
      )
      const draft = editDrafts.get(roomIdx)
      onDraftUpdate(roomIdx, {
        coordinates: newCoords,
        originalCoordinates: draft?.originalCoordinates ?? startCoords,
        isValid: !hasSelfintersection(newCoords),
        snapChanged: false,
      })
      return
    }

    // Draw mode: update preview cursor
    if (isAddingRoom) {
      setMouseSvg([mx, my])
      return
    }

    // Edge-insert hover: scan edges of selected room
    if (selectedRoomIndex !== null) {
      const selRoom = rooms.find(r => (r.room_index ?? rooms.indexOf(r)) === selectedRoomIndex)
      if (selRoom?.vector_region) {
        const draft = editDrafts.get(selectedRoomIndex)
        const coords: [number, number][] = draft
          ? draft.coordinates
          : (selRoom.vector_region.coordinates.slice(0, -1) as [number, number][])
        let best: typeof hoverEdge = null
        let bestDist = EDGE_HIT_DIST
        for (let i = 0; i < coords.length; i++) {
          const [ax, ay] = coords[i]
          const [bx, by] = coords[(i + 1) % coords.length]
          const res = nearestOnSegment(mx, my, ax, ay, bx, by)
          // Exclude points very close to existing vertices (those are handled by vertex drag)
          const distToA = Math.hypot(mx - ax, my - ay)
          const distToB = Math.hypot(mx - bx, my - by)
          if (res.dist < bestDist && distToA > handleR * 1.2 && distToB > handleR * 1.2) {
            bestDist = res.dist
            best = { roomIdx: selectedRoomIndex, edgeIdx: i, x: res.x, y: res.y }
          }
        }
        setHoverEdge(best)
        return
      }
    }
    setHoverEdge(null)
  }

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState.current) return
    const { roomIdx } = dragState.current
    dragState.current = null
    ;(e.currentTarget as Element).releasePointerCapture(e.pointerId)
    const draft = editDrafts.get(roomIdx)
    if (!draft) return
    const { coords: snapped, changed, isValid } = snapAndClean(draft.coordinates)
    onDraftUpdate(roomIdx, { ...draft, coordinates: snapped, snapChanged: changed, isValid })
  }

  // ── SVG click: draw mode point placement OR edge insert ─────────────────
  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const [cx, cy] = clientToSvg(e)

    // Draw mode
    if (isAddingRoom) {
      e.stopPropagation()
      if (drawPts.length >= 3) {
        const [fx, fy] = drawPts[0]
        if (Math.hypot(cx - fx, cy - fy) < CLOSE_DIST) {
          onRoomAdded(drawPts)
          return
        }
      }
      setDrawPts(prev => [...prev, [cx, cy]])
      return
    }

    // Edge insert
    if (hoverEdge && !dragState.current) {
      const { roomIdx, edgeIdx, x: nx, y: ny } = hoverEdge
      const selRoom = rooms.find(r => (r.room_index ?? rooms.indexOf(r)) === roomIdx)
      if (!selRoom?.vector_region) return
      const draft = editDrafts.get(roomIdx)
      const coords: [number, number][] = draft
        ? [...draft.coordinates]
        : (selRoom.vector_region.coordinates.slice(0, -1) as [number, number][])
      const newCoords: [number, number][] = [
        ...coords.slice(0, edgeIdx + 1),
        [nx, ny],
        ...coords.slice(edgeIdx + 1),
      ]
      onDraftUpdate(roomIdx, {
        coordinates: newCoords,
        originalCoordinates: draft?.originalCoordinates ?? coords,
        isValid: !hasSelfintersection(newCoords),
        snapChanged: false,
      })
      setHoverEdge(null)
    }
  }

  // ── Key handler: Escape to cancel draw or close ──────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAddingRoom) onCancelAdd()
      }
      if (e.key === 'Enter' && isAddingRoom && drawPts.length >= 3) {
        onRoomAdded(drawPts)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isAddingRoom, drawPts, onCancelAdd, onRoomAdded])

  // ── Cursor style ──────────────────────────────────────────────────────────
  let svgCursor = 'default'
  if (isAddingRoom) svgCursor = 'crosshair'
  else if (hoverEdge) svgCursor = 'cell'

  // ── derive closing-indicator for draw mode ────────────────────────────────
  const canClose = drawPts.length >= 3 && mouseSvg &&
    Math.hypot(mouseSvg[0] - drawPts[0][0], mouseSvg[1] - drawPts[0][1]) < CLOSE_DIST

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${vbW} ${vbH}`}
      preserveAspectRatio="xMidYMid meet"
      className="area-image-overlay"
      style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        pointerEvents: isAddingRoom ? 'all' : 'none',
        cursor: svgCursor,
      }}
      onPointerMove={handleSvgPointerMove}
      onPointerUp={handleSvgPointerUp}
      onClick={handleSvgClick}
    >
      {/* ── existing rooms ───────────────────────────────────────────────── */}
      {roomsWithVector.map(room => {
        const roomIdx = room.room_index ?? rooms.indexOf(room)
        const isSelected = selectedRoomIndex === roomIdx
        const draft = editDrafts.get(roomIdx)
        const rawCoords = draft
          ? draft.coordinates
          : (room.vector_region!.coordinates.slice(0, -1) as [number, number][])
        const pts = rawCoords.map(([x, y]) => `${x},${y}`).join(' ')
        const color = ROOM_COLORS[roomIdx % ROOM_COLORS.length]

        return (
          <g key={roomIdx} style={{ pointerEvents: isAddingRoom ? 'none' : 'all' }}>
            {/* Clickable outline */}
            <polygon
              points={pts}
              fill={isSelected ? color : 'transparent'}
              fillOpacity={isSelected ? 0.12 : 0}
              stroke={draft && !draft.isValid ? '#ef4444' : color}
              strokeWidth={isSelected ? 2.5 : 1.2}
              strokeOpacity={isSelected ? 1 : 0.7}
              style={{ cursor: 'pointer' }}
              onClick={e => { e.stopPropagation(); if (!dragState.current && !hoverEdge) onRoomClick(roomIdx) }}
            />

            {isSelected && (
              <>
                {/* Edge-insert hit areas (invisible wide stroke) */}
                {rawCoords.map(([ax, ay], i) => {
                  const [bx, by] = rawCoords[(i + 1) % rawCoords.length]
                  return (
                    <line
                      key={`e${i}`}
                      x1={ax} y1={ay} x2={bx} y2={by}
                      stroke="transparent"
                      strokeWidth={handleR * 2.5}
                      style={{ pointerEvents: 'stroke', cursor: 'cell' }}
                    />
                  )
                })}

                {/* Edge-insert hover indicator */}
                {hoverEdge && hoverEdge.roomIdx === roomIdx && (
                  <circle
                    cx={hoverEdge.x} cy={hoverEdge.y} r={handleR * 0.75}
                    fill={color} fillOpacity={0.85}
                    stroke="#fff" strokeWidth={handleR * 0.2}
                    style={{ pointerEvents: 'none' }}
                  />
                )}

                {/* Vertex control points */}
                {rawCoords.map(([x, y], vi) => (
                  <circle
                    key={vi}
                    cx={x} cy={y} r={handleR}
                    fill="rgba(255,255,255,0.9)"
                    stroke={color}
                    strokeWidth={handleR * 0.3}
                    style={{ cursor: 'crosshair', pointerEvents: 'all' }}
                    onPointerDown={e => {
                      e.stopPropagation(); e.preventDefault()
                      setHoverEdge(null)
                      ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
                      const roomVr = room.vector_region!.coordinates.slice(0, -1) as [number, number][]
                      const cur = draft ? [...draft.coordinates] : roomVr
                      dragState.current = { roomIdx, vertexIdx: vi, startCoords: cur }
                      onDraftUpdate(roomIdx, {
                        coordinates: cur,
                        originalCoordinates: draft?.originalCoordinates ?? roomVr,
                        isValid: true, snapChanged: false,
                      })
                    }}
                  />
                ))}
              </>
            )}
          </g>
        )
      })}

      {/* ── draw-new-room layer ──────────────────────────────────────────── */}
      {isAddingRoom && drawPts.length > 0 && (
        <g style={{ pointerEvents: 'none' }}>
          {/* Completed edges */}
          {drawPts.map(([x, y], i) => {
            if (i === 0) return null
            const [px, py] = drawPts[i - 1]
            return <line key={i} x1={px} y1={py} x2={x} y2={y}
              stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 3" />
          })}
          {/* Preview edge to cursor */}
          {mouseSvg && (
            <line
              x1={drawPts[drawPts.length - 1][0]} y1={drawPts[drawPts.length - 1][1]}
              x2={mouseSvg[0]} y2={mouseSvg[1]}
              stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 4" strokeOpacity={0.7}
            />
          )}
          {/* Closing preview polygon fill */}
          {drawPts.length >= 2 && mouseSvg && (
            <polygon
              points={[...drawPts, mouseSvg].map(([x, y]) => `${x},${y}`).join(' ')}
              fill="#f59e0b" fillOpacity={0.12} stroke="none"
            />
          )}
          {/* Placed vertices */}
          {drawPts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={handleR * 0.9}
              fill={i === 0 && canClose ? '#22c55e' : '#f59e0b'}
              stroke="#fff" strokeWidth={handleR * 0.25}
            />
          ))}
          {/* Close-snap ring on first point */}
          {drawPts.length >= 3 && (
            <circle
              cx={drawPts[0][0]} cy={drawPts[0][1]}
              r={CLOSE_DIST} fill="none"
              stroke="#22c55e" strokeWidth={1} strokeDasharray="4 3" strokeOpacity={0.5}
            />
          )}
        </g>
      )}

      {/* ── draw mode instructions overlay ──────────────────────────────── */}
      {isAddingRoom && (
        <text
          x={vbW / 2} y={vbH - vbH * 0.03}
          textAnchor="middle" fontSize={vbH * 0.025}
          fill="#f59e0b" stroke="rgba(0,0,0,0.6)" strokeWidth={vbH * 0.004} paintOrder="stroke"
        >
          {drawPts.length === 0
            ? '点击放置第一个顶点'
            : drawPts.length < 3
            ? `已放置 ${drawPts.length} 个点，继续点击添加（至少 3 个）`
            : '点击绿色起点闭合 · Enter 确认 · Esc 取消'}
        </text>
      )}
    </svg>
  )
}

// ─── Single-room vector edit panel ────────────────────────────────────────
// Shows ONLY the selected room's vector outline, zoomed to fit its bounding box.
// Provides drag-edit control points (same logic as VectorOverlay).
function SingleRoomVectorPanel({
  room,
  roomIdx,
  color,
  draft,
  onDraftUpdate,
}: {
  room: AnalyzeRoom
  roomIdx: number
  color: string
  draft: EditDraft | undefined
  onDraftUpdate: (roomIdx: number, draft: EditDraft) => void
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const dragState = useRef<{ vertexIdx: number; startCoords: [number, number][] } | null>(null)
  const [hoverEdge, setHoverEdge] = useState<{ edgeIdx: number; x: number; y: number } | null>(null)

  // Coords to render: draft first, then room.vector_region (without closing point)
  const coords: [number, number][] = draft
    ? draft.coordinates
    : (room.vector_region!.coordinates.slice(0, -1) as [number, number][])

  // Compute bounding box of this room with generous padding
  const PAD = 0.12
  const xs = coords.map(([x]) => x), ys = coords.map(([, y]) => y)
  const minX = Math.min(...xs), maxX = Math.max(...xs)
  const minY = Math.min(...ys), maxY = Math.max(...ys)
  const bw = Math.max(maxX - minX, 1), bh = Math.max(maxY - minY, 1)
  const vbX = minX - bw * PAD, vbY = minY - bh * PAD
  const vbW = bw * (1 + 2 * PAD), vbH = bh * (1 + 2 * PAD)
  const handleR = Math.max(bw, bh) * 0.025
  const EDGE_HIT_DIST = handleR * 1.5

  const clientToSvg = (e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>): [number, number] => {
    const svg = svgRef.current
    if (!svg) return [e.clientX, e.clientY]
    const pt = svg.createSVGPoint()
    pt.x = e.clientX; pt.y = e.clientY
    const svgPt = pt.matrixTransform(svg.getScreenCTM()!.inverse())
    return [svgPt.x, svgPt.y]
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const [mx, my] = clientToSvg(e)

    // Vertex drag takes priority
    if (dragState.current) {
      e.preventDefault()
      const { vertexIdx, startCoords } = dragState.current
      const newCoords: [number, number][] = startCoords.map((pt, i) =>
        i === vertexIdx ? [mx, my] : [...pt] as [number, number]
      )
      onDraftUpdate(roomIdx, {
        coordinates: newCoords,
        originalCoordinates: draft?.originalCoordinates ?? startCoords,
        isValid: !hasSelfintersection(newCoords),
        snapChanged: false,
      })
      return
    }

    // Edge hover detection
    let best: typeof hoverEdge = null
    let bestDist = EDGE_HIT_DIST
    for (let i = 0; i < coords.length; i++) {
      const [ax, ay] = coords[i]
      const [bx, by] = coords[(i + 1) % coords.length]
      const res = nearestOnSegment(mx, my, ax, ay, bx, by)
      const distToA = Math.hypot(mx - ax, my - ay)
      const distToB = Math.hypot(mx - bx, my - by)
      if (res.dist < bestDist && distToA > handleR * 1.2 && distToB > handleR * 1.2) {
        bestDist = res.dist
        best = { edgeIdx: i, x: res.x, y: res.y }
      }
    }
    setHoverEdge(best)
  }

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState.current) return
    dragState.current = null
    ;(e.currentTarget as Element).releasePointerCapture(e.pointerId)
    if (!draft) return
    const { coords: snapped, changed, isValid } = snapAndClean(draft.coordinates)
    onDraftUpdate(roomIdx, { ...draft, coordinates: snapped, snapChanged: changed, isValid })
  }

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!hoverEdge || dragState.current) return
    e.stopPropagation()
    const { edgeIdx, x: nx, y: ny } = hoverEdge
    const roomVr = room.vector_region!.coordinates.slice(0, -1) as [number, number][]
    const cur: [number, number][] = draft ? [...draft.coordinates] : roomVr
    const newCoords: [number, number][] = [
      ...cur.slice(0, edgeIdx + 1),
      [nx, ny],
      ...cur.slice(edgeIdx + 1),
    ]
    onDraftUpdate(roomIdx, {
      coordinates: newCoords,
      originalCoordinates: draft?.originalCoordinates ?? roomVr,
      isValid: !hasSelfintersection(newCoords),
      snapChanged: false,
    })
    setHoverEdge(null)
  }

  const points = coords.map(([x, y]) => `${x},${y}`).join(' ')

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      preserveAspectRatio="xMidYMid meet"
      className="area-image-overlay area-vector-overlay"
      style={{
        position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
        pointerEvents: 'none',
        cursor: hoverEdge ? 'cell' : 'default',
      }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onClick={handleSvgClick}
    >
      {/* Room polygon */}
      <polygon
        points={points}
        fill={color}
        fillOpacity={0.18}
        stroke={draft && !draft.isValid ? '#ef4444' : color}
        strokeWidth={handleR * 0.35}
        style={{ pointerEvents: 'none', transition: 'stroke 0.15s' }}
      />

      {/* Edge hit areas (invisible wide stroke) + hover indicator */}
      {coords.map(([ax, ay], i) => {
        const [bx, by] = coords[(i + 1) % coords.length]
        return (
          <g key={`edge-${i}`}>
            <line
              x1={ax} y1={ay} x2={bx} y2={by}
              stroke="transparent"
              strokeWidth={handleR * 3}
              style={{ pointerEvents: 'stroke', cursor: 'cell' }}
            />
            {hoverEdge?.edgeIdx === i && (
              <circle
                cx={hoverEdge.x} cy={hoverEdge.y}
                r={handleR * 0.75}
                fill={color} fillOpacity={0.9}
                stroke="#fff" strokeWidth={handleR * 0.2}
                style={{ pointerEvents: 'none' }}
              />
            )}
          </g>
        )
      })}

      {/* Control points */}
      {coords.map(([x, y], vi) => (
        <circle
          key={vi}
          cx={x} cy={y} r={handleR}
          fill="rgba(255,255,255,0.9)"
          stroke={color}
          strokeWidth={handleR * 0.35}
          style={{ cursor: 'crosshair', pointerEvents: 'all' }}
          onPointerDown={(e) => {
            e.stopPropagation()
            e.preventDefault()
            setHoverEdge(null)
            ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
            const roomVr = room.vector_region!.coordinates.slice(0, -1) as [number, number][]
            const currentCoords = draft ? [...draft.coordinates] : roomVr
            dragState.current = { vertexIdx: vi, startCoords: currentCoords }
            onDraftUpdate(roomIdx, {
              coordinates: currentCoords,
              originalCoordinates: draft?.originalCoordinates ?? roomVr,
              isValid: true,
              snapChanged: false,
            })
          }}
        />
      ))}

      {/* Vertex index labels for orientation */}
      {coords.map(([x, y], vi) => (
        <text
          key={`lbl-${vi}`}
          x={x} y={y - handleR * 1.4}
          textAnchor="middle"
          fontSize={handleR * 1.1}
          fill={color}
          style={{ pointerEvents: 'none', fontWeight: 700 }}
        >
          {vi + 1}
        </text>
      ))}
    </svg>
  )
}

