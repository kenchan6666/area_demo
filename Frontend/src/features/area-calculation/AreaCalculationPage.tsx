import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './areaCalculation.css'

type AnalyzeMode = 'production' | 'verify'
type AnalyzeResponse = {
  analysis_id: string
  rooms: Array<{
    name: string
    room_index?: number | null
    area_sqft: number
    area_ping: number
    area_ratio?: number | null
  }>
  total_area_sqft: number
  total_area_ping: number
  total_area_input?: number | null
  mask_base64?: string
  segmentation_mask_base64?: string
  ocr_detected_labels?: string[]
  message?: string | null
  mode: AnalyzeMode
}

type OverlayMode = 'segmentation' | 'boundary'

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'
const ROOM_COLORS = ['#ff6464', '#64c8ff', '#64ff96', '#ffc864', '#c864ff', '#ffff64', '#64ffff', '#ff96c8']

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

export function AreaCalculationPage() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [totalArea, setTotalArea] = useState<string>('1500')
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

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }

    if (!nextFile) {
      setPreviewUrl(null)
      return
    }

    setPreviewUrl(URL.createObjectURL(nextFile))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!file) {
      setError('请先上传平面图')
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('mode', 'production')
      formData.append('unit', 'sqft')

      const parsedArea = Number(totalArea)
      if (Number.isFinite(parsedArea) && parsedArea > 0) {
        formData.append('total_area', String(parsedArea))
      }

      const response = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        body: formData,
      })
      const payload = (await response.json().catch(() => ({}))) as AnalyzeResponse & { detail?: string }
      if (!response.ok) {
        throw new Error(payload.detail ?? `分析失败：HTTP ${response.status}`)
      }

      setOverlayMode('segmentation')
      setResult(payload)
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : '分析失败，请稍后再试'
      setError(message)
      setResult(null)
    } finally {
      setIsSubmitting(false)
    }
  }

  const computedTotalSqft = result?.total_area_sqft ?? 0
  const computedTotalPing = result?.total_area_ping ?? 0
  const displayedTotalInput = result?.total_area_input ?? (Number(totalArea) || 0)

  return (
    <section className="area-calculation-page">
      <article className="portal-card area-calc-controls">
        <h2>平面图面积计算</h2>
        <p>上传图纸后，系统会显示原图、分割结果及房间面积列表。上方可输入总面积（尺）。</p>
        <form className="area-calc-form" onSubmit={handleSubmit}>
          <label className="area-calc-field">
            <span>总面积（尺）</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={totalArea}
              onChange={(event) => setTotalArea(event.target.value)}
              placeholder="例如 1500"
            />
          </label>
          <label className="area-calc-field area-calc-upload">
            <span>平面图文件</span>
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
              onChange={(event) => handleFileChange(event.target.files?.[0] ?? null)}
            />
          </label>
          <button className="budget-cta area-calc-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? '分析中...' : '开始分析'}
          </button>
        </form>
        {error ? <p className="area-calc-error">{error}</p> : null}
      </article>

      <div className="area-calc-grid">
        <div className="area-calc-left">
          <article className="portal-card area-image-card">
            <h3>原图</h3>
            <div className="area-image-stage">
              {previewUrl ? <img src={previewUrl} alt="原始平面图" className="area-image-base" /> : <p>请先上传文件</p>}
            </div>
          </article>

          <article className="portal-card area-image-card">
            <div className="area-card-title-row">
              <h3>处理后图片</h3>
              <div className="segmented">
                <button
                  type="button"
                  className={overlayMode === 'segmentation' ? 'active' : ''}
                  onClick={() => setOverlayMode('segmentation')}
                >
                  分割区域
                </button>
                <button
                  type="button"
                  className={overlayMode === 'boundary' ? 'active' : ''}
                  onClick={() => setOverlayMode('boundary')}
                >
                  房间边界
                </button>
              </div>
            </div>
            <div className="area-image-stage">
              {previewUrl ? (
                <>
                  <img src={previewUrl} alt="平面图底图" className="area-image-base" />
                  {currentOverlayUrl ? <img src={currentOverlayUrl} alt="分割覆盖图" className="area-image-overlay" /> : null}
                </>
              ) : (
                <p>上传并分析后可查看处理结果</p>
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
            </>
          ) : (
            <p className="area-empty">暂无结果。上传图纸并点击“开始分析”后会显示房间列表。</p>
          )}
          {hasResult ? null : <p className="area-result-note">建议输入总面积（尺）以获得更可靠的房间面积分配。</p>}
        </aside>
      </div>
    </section>
  )
}
