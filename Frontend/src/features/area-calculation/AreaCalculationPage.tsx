import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUiStore } from '../../app/store'
import { resolveMessage } from '../../i18n/messages'
import './areaCalculation.css'
import type { AnalyzeResponse, PostfixPolygonMeta } from '../../types/domain'

type OverlayMode = 'segmentation' | 'boundary'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
const ROOM_COLORS = ['#ff6464', '#64c8ff', '#64ff96', '#ffc864', '#c864ff', '#ffff64', '#64ffff', '#ff96c8']
const LATEST_ANALYSIS_KEY = 'latest-analysis-result'
const ACTIVE_ANALYSIS_KEY = 'active-budget-analysis'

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
  const [closeDoors, setCloseDoors] = useState<boolean>(true)
  const [doorAssignmentMode, setDoorAssignmentMode] = useState<'seed' | 'bridge'>('seed')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AnalyzeResponse | null>(null)
  const [overlayMode, setOverlayMode] = useState<OverlayMode>('segmentation')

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
      formData.append('unit', 'sqft')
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
            <span>{resolveMessage('areaCalcTotalAreaLabel', locale, 'ui')}</span>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={totalArea}
              onChange={(event) => setTotalArea(event.target.value)}
              required
              placeholder={resolveMessage('areaCalcPlaceholder', locale, 'ui')}
            />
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
              </div>
            </div>
            <div className="area-image-stage">
              {baseImageUrl ? (
                <>
                  <img src={baseImageUrl} alt="平面图底图" className="area-image-base" />
                  {currentOverlayUrl ? <img src={currentOverlayUrl} alt="分割覆盖图" className="area-image-overlay" /> : null}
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
                {result.rooms.map((room, index) => (
                  <li key={`${room.name}-${index}`} className="area-room-item">
                    <span
                      className="area-room-dot"
                      style={{ backgroundColor: ROOM_COLORS[(room.room_index ?? index) % ROOM_COLORS.length] }}
                    />
                    <div className="area-room-meta">
                      <strong>{room.name}</strong>
                      <span>比例分配：{formatArea((room.area_ratio ?? 0) * 100)}%</span>
                    </div>
                    <div className="area-room-values">
                      <strong>{formatArea(room.area_sqft)} sq ft</strong>
                      <span>{formatArea(room.area_ping)} 坪</span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="area-total-row">
                <span>总面积（输入）</span>
                <strong>{formatArea(displayedTotalInput)} sq ft</strong>
              </div>
              <div className="area-total-row">
                <span>计算总面积</span>
                <strong>
                  {formatArea(computedTotalSqft)} sq ft ({formatArea(computedTotalPing)} 坪)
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
